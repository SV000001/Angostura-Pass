/** Gestión de perfiles locales y perfiles vinculados a Firebase Authentication. */

import { getDB, PERFIL_LOCAL_ID } from '../db/db';

export const PERFIL_CAMBIO_EVENTO = 'angosturapass:perfil-cambio';

function notificarCambioPerfil(idPerfil) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new CustomEvent(PERFIL_CAMBIO_EVENTO, {
        detail: { id_perfil: idPerfil },
      }),
    );
  }
}

/** Devuelve el ID del perfil actualmente seleccionado. */
export async function obtenerIdPerfilActivo() {
  const db = await getDB();
  const configuracion = await db.get('configuracion', 'perfil_activo');
  const idPerfil = configuracion?.valor || PERFIL_LOCAL_ID;
  const perfil = await db.get('perfiles', idPerfil);

  // Si una referencia de perfil quedó inválida, se vuelve al modo local.
  if (!perfil) {
    await usarPerfilLocal();
    return PERFIL_LOCAL_ID;
  }

  return idPerfil;
}

export async function obtenerPerfilActivo() {
  const db = await getDB();
  const idPerfil = await obtenerIdPerfilActivo();
  return db.get('perfiles', idPerfil);
}

export async function listarPerfiles() {
  const db = await getDB();
  return db.getAll('perfiles');
}

/**
 * Prepara el perfil vinculado a una identidad autenticada.
 * Se invoca al restaurar o iniciar una sesión de Firebase Authentication.
 * No almacena contraseñas, tokens ni credenciales sensibles.
 */
export async function registrarPerfilCuenta({
  uid,
  email = null,
  displayName = null,
  providerId = 'password',
}) {
  if (!uid || typeof uid !== 'string') {
    throw new Error('Se necesita un UID válido para crear el perfil de cuenta.');
  }

  const db = await getDB();
  const tx = db.transaction(['perfiles', 'configuracion'], 'readwrite');
  const perfiles = tx.objectStore('perfiles');
  const configuracion = tx.objectStore('configuracion');
  const anterior = await perfiles.get(uid);
  const ahora = new Date().toISOString();

  const perfil = {
    ...(anterior || {}),
    id_perfil: uid,
    tipo: 'cuenta',
    correo: email,
    nombre: displayName,
    proveedor: providerId,
    actualizado_en: ahora,
    creado_en: anterior?.creado_en || ahora,
  };

  await perfiles.put(perfil);
  await configuracion.put({
    clave: 'perfil_activo',
    valor: uid,
    actualizado_en: ahora,
  });
  await tx.done;

  notificarCambioPerfil(uid);
  return perfil;
}

/** Cambia al perfil local sin eliminar ni modificar los demás perfiles. */
export async function usarPerfilLocal() {
  const db = await getDB();
  const ahora = new Date().toISOString();
  const tx = db.transaction(['perfiles', 'configuracion'], 'readwrite');
  const perfiles = tx.objectStore('perfiles');
  const existente = await perfiles.get(PERFIL_LOCAL_ID);

  if (!existente) {
    await perfiles.put({
      id_perfil: PERFIL_LOCAL_ID,
      tipo: 'local',
      nombre: 'Visitante local',
      correo: null,
      proveedor: null,
      creado_en: ahora,
      actualizado_en: ahora,
    });
  }

  await tx.objectStore('configuracion').put({
    clave: 'perfil_activo',
    valor: PERFIL_LOCAL_ID,
    actualizado_en: ahora,
  });
  await tx.done;

  notificarCambioPerfil(PERFIL_LOCAL_ID);
}

/** Activa una cuenta ya registrada localmente (por ejemplo, tras iniciar sesión). */
export async function activarPerfil(idPerfil) {
  if (!idPerfil || typeof idPerfil !== 'string') {
    throw new Error('El identificador del perfil no es válido.');
  }

  const db = await getDB();
  const perfil = await db.get('perfiles', idPerfil);
  if (!perfil) {
    throw new Error('El perfil no está registrado en este dispositivo.');
  }

  await db.put('configuracion', {
    clave: 'perfil_activo',
    valor: idPerfil,
    actualizado_en: new Date().toISOString(),
  });

  notificarCambioPerfil(idPerfil);
}
