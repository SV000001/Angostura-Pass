/** Registro y consulta local de visitas y sellos por perfil de visitante. */

import { getDB, PERFIL_LOCAL_ID } from '../db/db';
import { obtenerIdPerfilActivo } from './profileService';
import { VISITA_REGISTRADA_EVENTO } from './appEvents';

function crearIdSello(idPerfil, idEstacion) {
  // Conserva las claves numéricas del perfil local histórico.
  // Los perfiles de cuenta usan una clave compuesta para evitar colisiones.
  return idPerfil === PERFIL_LOCAL_ID
    ? idEstacion
    : `${idPerfil}:${idEstacion}`;
}

function crearIdOperacion() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `op-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function resolverPerfil(idPerfil) {
  return idPerfil || obtenerIdPerfilActivo();
}

/** Guarda visita, sello y cola pendiente en una sola transacción local. */
export async function registrarVisita(estacion, idPerfil = null) {
  if (!estacion?.id_estacion) {
    throw new Error('La estación no tiene un identificador válido.');
  }

  const perfilId = await resolverPerfil(idPerfil);
  const db = await getDB();
  const perfil = await db.get('perfiles', perfilId);
  const esCuenta = perfil?.tipo === 'cuenta';
  const stores = ['registros_visitas', 'sellos'];
  if (esCuenta) stores.push('cola_sincronizacion');

  const tx = db.transaction(stores, 'readwrite');
  const visitasStore = tx.objectStore('registros_visitas');
  const sellosStore = tx.objectStore('sellos');

  const existente = await visitasStore
    .index('perfil_estacion')
    .get([perfilId, estacion.id_estacion]);

  if (existente) {
    await tx.done;
    return { yaExiste: true, visita: existente };
  }

  const nuevaVisita = {
    id_perfil: perfilId,
    id_estacion: estacion.id_estacion,
    codigo: estacion.codigo,
    nombre: estacion.nombre,
    categoria: estacion.categoria,
    emoji: estacion.emoji,
    fecha: new Date().toISOString(),
  };

  await visitasStore.add(nuevaVisita);
  await sellosStore.put({
    id_sello: crearIdSello(perfilId, estacion.id_estacion),
    id_perfil: perfilId,
    id_estacion: estacion.id_estacion,
    nombre: estacion.nombre,
    emoji: estacion.emoji,
    categoria: estacion.categoria,
    fecha: nuevaVisita.fecha,
  });

  if (esCuenta) {
    await tx.objectStore('cola_sincronizacion').put({
      id_operacion: crearIdOperacion(),
      id_perfil: perfilId,
      tipo: 'respaldar_visita',
      id_estacion: estacion.id_estacion,
      estado: 'pendiente',
      creado_en: nuevaVisita.fecha,
      intentos: 0,
    });
  }

  await tx.done;

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VISITA_REGISTRADA_EVENTO, {
      detail: { id_perfil: perfilId, id_estacion: estacion.id_estacion },
    }));
  }

  return { yaExiste: false, visita: nuevaVisita };
}

export async function obtenerVisitas(idPerfil = null) {
  const perfilId = await resolverPerfil(idPerfil);
  const db = await getDB();
  const tx = db.transaction('registros_visitas', 'readonly');
  const visitas = await tx.objectStore('registros_visitas')
    .index('id_perfil')
    .getAll(perfilId);
  await tx.done;
  return visitas.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
}

export async function yaVisitada(idEstacion, idPerfil = null) {
  const perfilId = await resolverPerfil(idPerfil);
  const db = await getDB();
  const tx = db.transaction('registros_visitas', 'readonly');
  const resultado = await tx.objectStore('registros_visitas')
    .index('perfil_estacion')
    .get([perfilId, idEstacion]);
  await tx.done;
  return Boolean(resultado);
}

export async function obtenerSellos(idPerfil = null) {
  const perfilId = await resolverPerfil(idPerfil);
  const db = await getDB();
  const tx = db.transaction('sellos', 'readonly');
  const sellos = await tx.objectStore('sellos').index('id_perfil').getAll(perfilId);
  await tx.done;
  return sellos;
}
