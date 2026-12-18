/**
 * stationService.js — Gestión dinámica del catálogo de estaciones (IndexedDB + Firestore).
 *
 * Estrategia Offline-First:
 *  - IndexedDB (`estaciones`) es la fuente local inmediata (funciona sin internet).
 *  - Si Firebase está configurado, `iniciarSincronizacionEstaciones()` escucha
 *    en tiempo real la colección `estaciones` de Firestore y actualiza IndexedDB
 *    automáticamente en todos los dispositivos conectados.
 *  - Las operaciones en `/admin` guardan en IndexedDB y sincronizan a Firestore.
 */

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { getDB } from '../db/db';
import defaultStations from '../data/stations';
import { firebaseConfigurado, firestore } from '../firebase/firebase';
import { ESTACIONES_ACTUALIZADAS_EVENTO } from './appEvents';

const CLAVE_SEED = 'catalogo_estaciones_inicializado';
const COLECCION_FIRESTORE = 'estaciones';

export const CATEGORIAS_ESTACION = {
  Flora: { colorBg: '#e8f5e9', colorText: '#2e7d32', emoji: '🌿' },
  Fauna: { colorBg: '#e3f2fd', colorText: '#1565c0', emoji: '🦅' },
  Energía: { colorBg: '#fff3e0', colorText: '#e65100', emoji: '⚡' },
};

const defaultPorId = new Map(defaultStations.map((s) => [Number(s.id_estacion), s]));

let unsubscribeFirestore = null;

function notificarCambioEstaciones() {
  window.dispatchEvent(new CustomEvent(ESTACIONES_ACTUALIZADAS_EVENTO));
}

/**
 * Convierte una estación a un objeto plano serializable para Firestore
 * (sin rutas de assets locales de Vite como `galeria`).
 */
function serializarParaFirestore(estacion) {
  const docData = {
    id: Number(estacion.id_estacion),
    id_estacion: Number(estacion.id_estacion),
    codigo: String(estacion.codigo || '').trim().toUpperCase(),
    nombre: String(estacion.nombre || '').trim(),
    categoria: estacion.categoria || 'Flora',
    subcategoria: estacion.subcategoria || estacion.categoria || 'Flora',
    emoji: estacion.emoji || '🌿',
    colorBg: estacion.colorBg || '#e8f5e9',
    colorText: estacion.colorText || '#2e7d32',
    descripcion: String(estacion.descripcion || '').trim(),
    actualizado_en: new Date().toISOString(),
  };

  if (estacion.estadoCatalogo) {
    docData.estadoCatalogo = estacion.estadoCatalogo;
  }

  if (estacion.ficha) {
    docData.ficha = { ...estacion.ficha };
  }

  return docData;
}

/**
 * Combina datos remotos de Firestore con recursos locales (ej. galería de fotos).
 */
function hidratarDesdeFirestore(remoteData) {
  const idNum = Number(remoteData.id_estacion ?? remoteData.id);
  const base = defaultPorId.get(idNum);
  const combinada = {
    ...remoteData,
    id: idNum,
    id_estacion: idNum,
  };
  if (base?.galeria && !combinada.galeria) {
    combinada.galeria = base.galeria;
  }
  return combinada;
}

/**
 * Siembra las estaciones iniciales la primera vez que se abre la app.
 */
async function asegurarSemillaInicial() {
  const db = await getDB();
  const yaInicializado = await db.get('configuracion', CLAVE_SEED);
  if (yaInicializado) return;

  const existentes = await db.getAll('estaciones');
  const tx = db.transaction(['estaciones', 'configuracion'], 'readwrite');
  const storeEstaciones = tx.objectStore('estaciones');

  if (existentes.length === 0) {
    for (const st of defaultStations) {
      await storeEstaciones.put(st);
    }
  }

  await tx.objectStore('configuracion').put({
    clave: CLAVE_SEED,
    valor: true,
    actualizado_en: new Date().toISOString(),
  });

  await tx.done;
}

/**
 * Reemplaza el store local `estaciones` con la lista recibida desde Firestore.
 */
async function aplicarCatalogoRemotoEnIndexedDB(listaRemota) {
  const db = await getDB();
  const tx = db.transaction(['estaciones', 'configuracion'], 'readwrite');
  const store = tx.objectStore('estaciones');
  await store.clear();
  for (const st of listaRemota) {
    await store.put(hidratarDesdeFirestore(st));
  }
  await tx.objectStore('configuracion').put({
    clave: CLAVE_SEED,
    valor: true,
    actualizado_en: new Date().toISOString(),
  });
  await tx.done;
  notificarCambioEstaciones();
}

/**
 * Sube todo el catálogo actual de IndexedDB a Firestore si la colección remota está vacía,
 * o sobrescribe Firestore con el catálogo local cuando se restablece desde Admin.
 */
export async function sincronizarCatalogoCompletoAFirestore(forzarSobrescritura = false) {
  if (!firebaseConfigurado || !firestore) {
    return { ok: false, motivo: 'no-configurado' };
  }

  const colRef = collection(firestore, COLECCION_FIRESTORE);
  const snap = await getDocs(colRef);

  if (!forzarSobrescritura && !snap.empty) {
    return { ok: true, motivo: 'ya-existe' };
  }

  const locales = await obtenerEstaciones();
  const batch = writeBatch(firestore);

  if (forzarSobrescritura) {
    const idsLocales = new Set(locales.map((s) => String(s.id_estacion)));
    snap.forEach((d) => {
      if (!idsLocales.has(d.id)) {
        batch.delete(d.ref);
      }
    });
  }

  for (const st of locales) {
    const ref = doc(firestore, COLECCION_FIRESTORE, String(st.id_estacion));
    batch.set(ref, serializarParaFirestore(st));
  }

  await batch.commit();
  return { ok: true, motivo: 'subido' };
}

/**
 * Inicia la escucha en tiempo real de `estaciones` en Firestore.
 * Se llama una vez en App.jsx para que todos los dispositivos reciban cambios de /admin.
 */
export function iniciarSincronizacionEstaciones(onEstadoCambio) {
  if (!firebaseConfigurado || !firestore) {
    onEstadoCambio?.('local');
    return () => {};
  }

  if (unsubscribeFirestore) {
    return unsubscribeFirestore;
  }

  const colRef = collection(firestore, COLECCION_FIRESTORE);

  unsubscribeFirestore = onSnapshot(
    colRef,
    async (snapshot) => {
      try {
        if (snapshot.empty) {
          // Si la colección en Firestore aún está vacía, intentar poblarla o usar local
          onEstadoCambio?.('conectado');
          return;
        }
        const lista = snapshot.docs.map((d) => d.data());
        await aplicarCatalogoRemotoEnIndexedDB(lista);
        onEstadoCambio?.('sincronizado');
      } catch (err) {
        console.error('Error aplicando catálogo remoto:', err);
        onEstadoCambio?.('error');
      }
    },
    (error) => {
      console.warn('Escucha Firestore estaciones:', error?.code || error?.message);
      if (error?.code === 'permission-denied') {
        onEstadoCambio?.('sin-permisos');
      } else {
        onEstadoCambio?.('offline');
      }
    },
  );

  return () => {
    if (unsubscribeFirestore) {
      unsubscribeFirestore();
      unsubscribeFirestore = null;
    }
  };
}

/**
 * Devuelve todas las estaciones almacenadas ordenadas por id_estacion.
 */
export async function obtenerEstaciones() {
  await asegurarSemillaInicial();
  const db = await getDB();
  const lista = await db.getAll('estaciones');
  return lista.sort((a, b) => Number(a.id_estacion) - Number(b.id_estacion));
}

/**
 * Obtiene una estación por su id numérico.
 */
export async function obtenerEstacionPorId(id) {
  await asegurarSemillaInicial();
  const db = await getDB();
  return (await db.get('estaciones', Number(id))) ?? null;
}

/**
 * Sugiere el siguiente código disponible (ej. ANG008).
 */
export function sugerirSiguienteCodigo(estaciones = []) {
  let maxNum = 0;
  for (const s of estaciones) {
    const match = String(s.codigo || '').match(/ANG(\d+)/i);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `ANG${String(maxNum + 1).padStart(3, '0')}`;
}

/**
 * Crea o actualiza una estación en IndexedDB y la sincroniza con Firestore.
 * @param {object} datos
 * @returns {Promise<{ estacion: object, nube: string }>}
 */
export async function guardarEstacion(datos) {
  await asegurarSemillaInicial();
  const db = await getDB();
  const todas = await db.getAll('estaciones');

  const codigoLimpio = String(datos.codigo || '').trim().toUpperCase();
  if (!/^ANG\d{3}$/.test(codigoLimpio)) {
    throw new Error('El código debe tener el formato ANG seguido de 3 dígitos (ej. ANG008).');
  }

  const nombreLimpio = String(datos.nombre || '').trim();
  if (!nombreLimpio) {
    throw new Error('El nombre de la estación es obligatorio.');
  }

  const descripcionLimpia = String(datos.descripcion || '').trim();
  if (!descripcionLimpia) {
    throw new Error('La descripción de la estación es obligatoria.');
  }

  const esEdicion = datos.id_estacion != null;
  const idObjetivo = esEdicion
    ? Number(datos.id_estacion)
    : todas.reduce((max, s) => Math.max(max, Number(s.id_estacion) || 0), 0) + 1;

  const codigoDuplicado = todas.find(
    (s) => s.codigo.toUpperCase() === codigoLimpio && Number(s.id_estacion) !== idObjetivo,
  );
  if (codigoDuplicado) {
    throw new Error(`Ya existe otra estación con el código ${codigoLimpio}.`);
  }

  const categoria = CATEGORIAS_ESTACION[datos.categoria] ? datos.categoria : 'Flora';
  const estiloCat = CATEGORIAS_ESTACION[categoria];

  const existente = esEdicion ? await db.get('estaciones', idObjetivo) : null;

  let ficha = existente?.ficha;
  if (datos.ficha && (datos.ficha.nombreComun?.trim() || datos.ficha.nombreCientifico?.trim())) {
    ficha = {
      nombreComun: datos.ficha.nombreComun?.trim() || '',
      nombreCientifico: datos.ficha.nombreCientifico?.trim() || '',
      caracteristicas: datos.ficha.caracteristicas?.trim() || '',
      habitat: datos.ficha.habitat?.trim() || '',
      alimentacion: datos.ficha.alimentacion?.trim() || '',
      presenciaLocal: datos.ficha.presenciaLocal?.trim() || '',
      estadoConservacion: datos.ficha.estadoConservacion?.trim() || '',
      fuenteContenido: datos.ficha.fuenteContenido?.trim() || 'Registro administrativo AngosturaPASS',
    };
  } else if (datos.ficha === null) {
    ficha = undefined;
  }

  const estacionFinal = {
    ...(existente || {}),
    id: idObjetivo,
    id_estacion: idObjetivo,
    codigo: codigoLimpio,
    nombre: nombreLimpio,
    categoria,
    subcategoria: String(datos.subcategoria || '').trim() || categoria,
    emoji: String(datos.emoji || '').trim() || estiloCat.emoji,
    colorBg: estiloCat.colorBg,
    colorText: estiloCat.colorText,
    descripcion: descripcionLimpia,
  };

  if (ficha) {
    estacionFinal.ficha = ficha;
  } else {
    delete estacionFinal.ficha;
  }

  await db.put('estaciones', estacionFinal);
  notificarCambioEstaciones();

  let nube = 'local';
  if (firebaseConfigurado && firestore) {
    try {
      // Asegura que las demás estaciones iniciales existan en Firestore antes del primer cambio
      await sincronizarCatalogoCompletoAFirestore(false);
      const ref = doc(firestore, COLECCION_FIRESTORE, String(estacionFinal.id_estacion));
      const batch = writeBatch(firestore);
      batch.set(ref, serializarParaFirestore(estacionFinal));
      await batch.commit();
      nube = 'sincronizado';
    } catch (err) {
      console.warn('No se pudo sincronizar estación con Firestore:', err);
      nube = err?.code === 'permission-denied' ? 'sin-permisos' : 'pendiente';
    }
  }

  return { estacion: estacionFinal, nube };
}

/**
 * Elimina una estación del catálogo local y de Firestore.
 */
export async function eliminarEstacion(idEstacion) {
  await asegurarSemillaInicial();
  const db = await getDB();
  await db.delete('estaciones', Number(idEstacion));
  notificarCambioEstaciones();

  if (firebaseConfigurado && firestore) {
    try {
      await sincronizarCatalogoCompletoAFirestore(false);
      await deleteDoc(doc(firestore, COLECCION_FIRESTORE, String(Number(idEstacion))));
      return 'sincronizado';
    } catch (err) {
      console.warn('No se pudo eliminar estación en Firestore:', err);
      return err?.code === 'permission-denied' ? 'sin-permisos' : 'pendiente';
    }
  }

  return 'local';
}

/**
 * Restablece el catálogo inicial de estaciones (ANG001–ANG007) en local y Firestore.
 */
export async function restablecerEstacionesPorDefecto() {
  const db = await getDB();
  const tx = db.transaction(['estaciones', 'configuracion'], 'readwrite');
  const store = tx.objectStore('estaciones');
  await store.clear();
  for (const st of defaultStations) {
    await store.put(st);
  }
  await tx.objectStore('configuracion').put({
    clave: CLAVE_SEED,
    valor: true,
    actualizado_en: new Date().toISOString(),
  });
  await tx.done;
  notificarCambioEstaciones();

  if (firebaseConfigurado && firestore) {
    try {
      await sincronizarCatalogoCompletoAFirestore(true);
      return 'sincronizado';
    } catch (err) {
      console.warn('No se pudo restablecer catálogo en Firestore:', err);
      return err?.code === 'permission-denied' ? 'sin-permisos' : 'pendiente';
    }
  }

  return 'local';
}
