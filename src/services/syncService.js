/**
 * Sincronización del Pasaporte Digital entre IndexedDB y Cloud Firestore.
 *
 * IndexedDB sigue siendo la fuente de trabajo offline. Firestore es el respaldo
 * opcional asociado al UID autenticado. La sincronización es idempotente por
 * estación y conserva la primera fecha de visita.
 */

import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, firestore, exigirFirebaseConfigurado } from '../firebase/firebase';
import { getDB, PERFIL_LOCAL_ID } from '../db/db';
import { activarPerfil, registrarPerfilCuenta, obtenerIdPerfilActivo } from './profileService';
import stations from '../data/stations';
import { SINCRONIZACION_ACTUALIZADA_EVENTO } from './appEvents';

const estacionesPorId = new Map(stations.map((station) => [Number(station.id_estacion), station]));

function ahoraISO() {
  return new Date().toISOString();
}

function fechaComoNumero(value) {
  const resultado = new Date(value || 0).getTime();
  return Number.isFinite(resultado) ? resultado : 0;
}

function conservarPrimeraVisita(a, b) {
  if (!a) return b;
  if (!b) return a;
  return fechaComoNumero(a.fecha) <= fechaComoNumero(b.fecha) ? a : b;
}


const PREFIJO_QUIZ = (idPerfil) => `quiz_aprobado:${idPerfil}:`;

function normalizarQuiz(data, fallbackId) {
  const idEstacion = Number(data?.id_estacion ?? fallbackId);
  if (!estacionesPorId.has(idEstacion) || data?.aprobado === false) return null;
  if (data?.aprobado !== true && data?.valor !== true) return null;

  const aciertos = Number(data?.aciertos);
  const total = Number(data?.total);
  return {
    id_estacion: idEstacion,
    aprobado: true,
    aciertos: Number.isInteger(aciertos) ? aciertos : 2,
    total: Number.isInteger(total) && total > 0 ? total : 3,
    actualizado_en: typeof data?.actualizado_en === 'string'
      ? data.actualizado_en
      : ahoraISO(),
  };
}

function conservarQuizMasReciente(a, b) {
  if (!a) return b;
  if (!b) return a;
  return fechaComoNumero(b.actualizado_en) > fechaComoNumero(a.actualizado_en) ? b : a;
}

async function obtenerQuizzesAprobadosLocales(db, perfiles) {
  const configuraciones = await db.getAll('configuracion');
  const resultado = new Map();

  for (const idPerfil of perfiles) {
    const prefijo = PREFIJO_QUIZ(idPerfil);
    for (const registro of configuraciones) {
      if (!registro.clave?.startsWith(prefijo) || registro.valor !== true) continue;
      const idEstacion = Number(registro.clave.slice(prefijo.length));
      const quiz = normalizarQuiz({ ...registro, aprobado: true, id_estacion: idEstacion }, idEstacion);
      if (!quiz) continue;
      resultado.set(idEstacion, conservarQuizMasReciente(resultado.get(idEstacion), quiz));
    }
  }

  return [...resultado.values()];
}

function validarSesion(uid) {
  exigirFirebaseConfigurado();
  if (!uid || !auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('La sesión no corresponde al usuario que intenta sincronizar el pasaporte.');
  }
}

function normalizarVisita(data, fallbackId) {
  const idEstacion = Number(data?.id_estacion ?? fallbackId);
  const estacion = estacionesPorId.get(idEstacion);
  if (!estacion) return null;

  return {
    id_estacion: idEstacion,
    codigo: estacion.codigo,
    nombre: estacion.nombre,
    categoria: estacion.categoria,
    emoji: estacion.emoji,
    fecha: typeof data.fecha === 'string' ? data.fecha : ahoraISO(),
  };
}

async function contarPendientesInterno(db, uid) {
  const registros = await db.getAllFromIndex('cola_sincronizacion', 'id_perfil', uid);
  return registros.filter((registro) => registro.estado !== 'completada').length;
}

export async function contarProgresoLocalPendiente(uid) {
  if (!uid) return 0;
  const db = await getDB();
  const [visitasLocales, visitasCuenta] = await Promise.all([
    db.getAllFromIndex('registros_visitas', 'id_perfil', PERFIL_LOCAL_ID),
    db.getAllFromIndex('registros_visitas', 'id_perfil', uid),
  ]);

  const cuentaPorEstacion = new Map(
    visitasCuenta.map((visita) => [Number(visita.id_estacion), visita]),
  );

  return visitasLocales.filter((visita) => {
    const existente = cuentaPorEstacion.get(Number(visita.id_estacion));
    return !existente || fechaComoNumero(visita.fecha) < fechaComoNumero(existente.fecha);
  }).length;
}

async function aplicarVisitasEnPerfil(db, uid, visitas, quizzes) {
  const tx = db.transaction(
    ['registros_visitas', 'sellos', 'cola_sincronizacion', 'configuracion'],
    'readwrite',
  );
  const visitasStore = tx.objectStore('registros_visitas');
  const sellosStore = tx.objectStore('sellos');
  const colaStore = tx.objectStore('cola_sincronizacion');
  const configuracionStore = tx.objectStore('configuracion');

  for (const visita of visitas) {
    const existente = await visitasStore.index('perfil_estacion').get([
      uid,
      visita.id_estacion,
    ]);

    if (!existente) {
      await visitasStore.add({ ...visita, id_perfil: uid });
    } else if (fechaComoNumero(visita.fecha) < fechaComoNumero(existente.fecha)) {
      await visitasStore.put({
        ...existente,
        ...visita,
        id_registro: existente.id_registro,
        id_perfil: uid,
      });
    }

    const idSello = `${uid}:${visita.id_estacion}`;
    const selloExistente = await sellosStore.get(idSello);
    if (!selloExistente || fechaComoNumero(visita.fecha) < fechaComoNumero(selloExistente.fecha)) {
      await sellosStore.put({
        id_sello: idSello,
        id_perfil: uid,
        id_estacion: visita.id_estacion,
        nombre: visita.nombre,
        emoji: visita.emoji,
        categoria: visita.categoria,
        fecha: visita.fecha,
      });
    }
  }

  // Solo se retiran operaciones de estaciones incluidas en este lote.
  // Una visita registrada mientras la red estaba procesando otra sincronización
  // permanece en la cola para el siguiente ciclo.
  const estacionesRespaldadas = new Set(visitas.map((visita) => Number(visita.id_estacion)));
  const pendientes = await colaStore.index('id_perfil').getAll(uid);
  for (const operacion of pendientes) {
    if (estacionesRespaldadas.has(Number(operacion.id_estacion))) {
      await colaStore.delete(operacion.id_operacion);
    }
  }

  // Recupera las aprobaciones fusionadas en el perfil de cuenta de este dispositivo.
  for (const quiz of quizzes) {
    await configuracionStore.put({
      clave: `${PREFIJO_QUIZ(uid)}${quiz.id_estacion}`,
      valor: true,
      aciertos: quiz.aciertos,
      total: quiz.total,
      actualizado_en: quiz.actualizado_en,
    });
  }

  const syncedAt = ahoraISO();
  await configuracionStore.put({
    clave: `ultimo_respaldo_${uid}`,
    valor: syncedAt,
    actualizado_en: syncedAt,
  });
  await tx.done;

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SINCRONIZACION_ACTUALIZADA_EVENTO, {
      detail: { uid, syncedAt, count: visitas.length },
    }));
  }

  return syncedAt;
}

/**
 * Fusiona las visitas locales del UID con Firestore. El identificador de cada
 * documento remoto es el número de estación, por lo que una visita no se duplica.
 */
export async function sincronizarPasaporte(uid = auth?.currentUser?.uid) {
  validarSesion(uid);

  const db = await getDB();
  const pendingCount = await contarPendientesInterno(db, uid);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline', pendingCount };
  }

  // Asegura que el perfil autenticado exista y sea el perfil activo del dispositivo.
  const user = auth.currentUser;
  const perfilCuenta = await db.get('perfiles', uid);
  if (!perfilCuenta) {
    await registrarPerfilCuenta({
      uid,
      email: user.email || null,
      displayName: user.displayName || null,
      providerId: user.providerData?.[0]?.providerId || 'password',
    });
  }
  const perfilActivo = await obtenerIdPerfilActivo();
  if (perfilActivo !== uid) await activarPerfil(uid);

  const [visitasLocales, snapshotRemoto, quizzesLocales, snapshotQuizzesRemotos] = await Promise.all([
    db.getAllFromIndex('registros_visitas', 'id_perfil', uid),
    getDocs(collection(firestore, 'users', uid, 'visitas')),
    // El perfil local también se incorpora: el álbum ya considera sus quizzes
    // aprobados cuando el visitante inicia sesión en el mismo dispositivo.
    obtenerQuizzesAprobadosLocales(db, [uid, PERFIL_LOCAL_ID]),
    getDocs(collection(firestore, 'users', uid, 'quizzes')),
  ]);

  const fusionadas = new Map();
  for (const documento of snapshotRemoto.docs) {
    const visita = normalizarVisita(documento.data(), documento.id);
    if (visita) fusionadas.set(visita.id_estacion, visita);
  }

  for (const visitaLocal of visitasLocales) {
    const normalizada = normalizarVisita(visitaLocal, visitaLocal.id_estacion);
    if (!normalizada) continue;
    const anterior = fusionadas.get(normalizada.id_estacion);
    fusionadas.set(
      normalizada.id_estacion,
      conservarPrimeraVisita(anterior, normalizada),
    );
  }

  const visitasFinales = [...fusionadas.values()].sort(
    (a, b) => a.id_estacion - b.id_estacion,
  );

  // Fusiona quizzes de Firestore con las aprobaciones locales del perfil de
  // cuenta y del visitante local. Cada estación tiene un único documento.
  const quizzesFusionados = new Map();
  for (const documento of snapshotQuizzesRemotos.docs) {
    const quiz = normalizarQuiz(documento.data(), documento.id);
    if (quiz) quizzesFusionados.set(quiz.id_estacion, quiz);
  }
  for (const quiz of quizzesLocales) {
    quizzesFusionados.set(
      quiz.id_estacion,
      conservarQuizMasReciente(quizzesFusionados.get(quiz.id_estacion), quiz),
    );
  }
  const quizzesFinales = [...quizzesFusionados.values()].sort(
    (a, b) => a.id_estacion - b.id_estacion,
  );

  const batch = writeBatch(firestore);
  const userRef = doc(firestore, 'users', uid);
  const providerId = user.providerData?.[0]?.providerId || 'password';

  batch.set(userRef, {
    uid,
    correo: user.email || null,
    nombre: user.displayName || null,
    proveedor: providerId,
    schemaVersion: 3,
    ultimo_respaldo: serverTimestamp(),
  }, { merge: true });

  for (const visita of visitasFinales) {
    const visitaRef = doc(firestore, 'users', uid, 'visitas', String(visita.id_estacion));
    batch.set(visitaRef, visita, { merge: true });
  }

  for (const quiz of quizzesFinales) {
    const quizRef = doc(firestore, 'users', uid, 'quizzes', String(quiz.id_estacion));
    batch.set(quizRef, quiz, { merge: true });
  }

  await batch.commit();
  const syncedAt = await aplicarVisitasEnPerfil(db, uid, visitasFinales, quizzesFinales);

  return {
    status: 'synced',
    pendingCount: 0,
    syncedAt,
    stationCount: visitasFinales.length,
    quizCount: quizzesFinales.length,
  };
}

/**
 * Copia el pasaporte del perfil local al perfil autenticado. No borra el perfil
 * local ni sus visitas; el visitante puede volver a usarlo al cerrar sesión.
 */
export async function combinarProgresoLocalConCuenta(uid = auth?.currentUser?.uid) {
  validarSesion(uid);
  const db = await getDB();
  const [visitasLocales, visitasCuenta] = await Promise.all([
    db.getAllFromIndex('registros_visitas', 'id_perfil', PERFIL_LOCAL_ID),
    db.getAllFromIndex('registros_visitas', 'id_perfil', uid),
  ]);

  const fusionadas = new Map();
  for (const visita of visitasCuenta) {
    const normalizada = normalizarVisita(visita, visita.id_estacion);
    if (normalizada) fusionadas.set(normalizada.id_estacion, normalizada);
  }
  for (const visita of visitasLocales) {
    const normalizada = normalizarVisita(visita, visita.id_estacion);
    if (!normalizada) continue;
    fusionadas.set(
      normalizada.id_estacion,
      conservarPrimeraVisita(fusionadas.get(normalizada.id_estacion), normalizada),
    );
  }

  const visitasFinales = [...fusionadas.values()];
  // Aplicamos la fusión local antes de intentar la red: funciona también offline.
  const tx = db.transaction(
    ['registros_visitas', 'sellos', 'cola_sincronizacion'],
    'readwrite',
  );
  const visitasStore = tx.objectStore('registros_visitas');
  const sellosStore = tx.objectStore('sellos');
  const colaStore = tx.objectStore('cola_sincronizacion');

  for (const visita of visitasFinales) {
    const existente = await visitasStore.index('perfil_estacion').get([
      uid,
      visita.id_estacion,
    ]);
    if (!existente) {
      await visitasStore.add({ ...visita, id_perfil: uid });
    } else if (fechaComoNumero(visita.fecha) < fechaComoNumero(existente.fecha)) {
      await visitasStore.put({
        ...existente,
        ...visita,
        id_registro: existente.id_registro,
        id_perfil: uid,
      });
    }

    const idSello = `${uid}:${visita.id_estacion}`;
    await sellosStore.put({
      id_sello: idSello,
      id_perfil: uid,
      id_estacion: visita.id_estacion,
      nombre: visita.nombre,
      emoji: visita.emoji,
      categoria: visita.categoria,
      fecha: visita.fecha,
    });

    await colaStore.put({
      id_operacion: `${uid}:${visita.id_estacion}`,
      id_perfil: uid,
      tipo: 'respaldar_visita',
      id_estacion: visita.id_estacion,
      estado: 'pendiente',
      creado_en: ahoraISO(),
      intentos: 0,
    });
  }
  await tx.done;

  await activarPerfil(uid);
  try {
    const resultado = await sincronizarPasaporte(uid);
    return {
      ...resultado,
      localMerged: true,
      localCount: visitasLocales.length,
      accountCount: visitasFinales.length,
    };
  } catch (error) {
    // La unión local ya quedó guardada. Un fallo de red no revierte esa copia;
    // las operaciones permanecen pendientes para un reintento automático.
    const pendingCount = await contarPendientesInterno(db, uid);
    return {
      status: 'pending',
      pendingCount,
      error: error?.message || 'No se pudo completar el respaldo remoto.',
      localMerged: true,
      localCount: visitasLocales.length,
      accountCount: visitasFinales.length,
    };
  }
}

export async function obtenerEstadoRespaldo(uid = auth?.currentUser?.uid) {
  if (!uid) return { pendingCount: 0, lastSyncAt: null };
  const db = await getDB();
  const [pendingCount, configuracion] = await Promise.all([
    contarPendientesInterno(db, uid),
    db.get('configuracion', `ultimo_respaldo_${uid}`),
  ]);
  return {
    pendingCount,
    lastSyncAt: configuracion?.valor || null,
  };
}
