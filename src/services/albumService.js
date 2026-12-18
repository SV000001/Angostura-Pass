/**
 * albumService.js — Desbloqueo de especies del Álbum según las estaciones visitadas.
 *
 * REGLA (opción "mixta" + mini quiz):
 *  - Una estación queda COMPLETADA cuando el visitante registró su visita (sello)
 *    Y aprobó el mini quiz de esa estación (src/data/quizzes.js).
 *  - Cada estación completada desbloquea sus especies TEMÁTICAS
 *    (las que tienen `estacion` en species.js, 5 por estación).
 *  - Además desbloquea un grupo de especies SORPRESA: las especies sin `estacion`
 *    se mezclan con una semilla propia de cada perfil y se reparten en partes
 *    iguales entre las estaciones.
 *
 * No se guarda qué salió: todo se calcula a partir de las visitas ya registradas
 * y de la semilla, por eso el resultado es siempre el mismo para el mismo perfil
 * y se restaura solo al sincronizar la cuenta (las visitas ya se respaldan).
 */

import species from '../data/species';
import stations from '../data/stations';
import { tieneQuiz } from '../data/quizzes';
import { getDB, PERFIL_LOCAL_ID } from '../db/db';
import { obtenerVisitas } from './visitService';
import { obtenerIdPerfilActivo } from './profileService';
import { QUIZ_APROBADO_EVENTO } from './appEvents';

export const ALBUM_CAMBIO_EVENTO = 'angosturapass:album-cambio';

const CLAVE_DEMO = 'angosturapass:album-demo';
const prefijoVistas = 'angosturapass:album-vistas:';

/* ── Números pseudoaleatorios con semilla (mismo texto → misma mezcla) ── */

function hashSemilla(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function crearAleatorio(semilla) {
  let a = hashSemilla(semilla);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mezclar(lista, semilla) {
  const azar = crearAleatorio(`angosturapass:album:${semilla}`);
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Semilla del perfil. Las cuentas usan su propio id (igual en todos los
 * dispositivos). El perfil local guarda una semilla aleatoria en este dispositivo
 * para que cada visitante anónimo tenga un álbum distinto.
 */
async function obtenerSemilla(idPerfil) {
  if (idPerfil !== PERFIL_LOCAL_ID) return idPerfil;
  const db = await getDB();
  const guardada = await db.get('configuracion', 'album_semilla');
  if (guardada?.valor) return guardada.valor;
  const valor = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  await db.put('configuracion', {
    clave: 'album_semilla',
    valor,
    actualizado_en: new Date().toISOString(),
  });
  return valor;
}

/**
 * Reparto completo estación → especies (función pura, sin acceso a datos).
 * Devuelve un Map id_estacion → { tematicas: [slug], sorpresa: [slug] }.
 */
export function repartirEspecies(semilla) {
  const ids = stations.map((s) => s.id_estacion).sort((a, b) => a - b);
  const reparto = new Map(ids.map((id) => [id, { tematicas: [], sorpresa: [] }]));

  species.forEach((e) => {
    if (e.estacion && reparto.has(e.estacion)) reparto.get(e.estacion).tematicas.push(e.slug);
  });

  const sinEstacion = mezclar(
    species.filter((e) => !e.estacion || !reparto.has(e.estacion)).map((e) => e.slug),
    semilla,
  );
  const base = Math.floor(sinEstacion.length / ids.length);
  const extra = sinEstacion.length % ids.length;

  let cursor = 0;
  ids.forEach((id, i) => {
    const cantidad = base + (i < extra ? 1 : 0);
    reparto.get(id).sorpresa = sinEstacion.slice(cursor, cursor + cantidad);
    cursor += cantidad;
  });

  return reparto;
}

/* ── Quizzes aprobados: IndexedDB local + respaldo en Firestore para cuentas ── */

const prefijoQuiz = (idPerfil) => `quiz_aprobado:${idPerfil}:`;

/** Ids de estación cuyo quiz fue aprobado por el perfil. */
export async function obtenerQuizAprobados(idPerfil) {
  const db = await getDB();
  const prefijo = prefijoQuiz(idPerfil);
  const registros = await db.getAll('configuracion', IDBKeyRange.bound(prefijo, `${prefijo}\uffff`));
  return new Set(registros.map((r) => Number(r.clave.slice(prefijo.length))));
}

/** Guarda el quiz de una estación como aprobado para el perfil activo. */
export async function aprobarQuiz(idEstacion, { aciertos, total }, idPerfil = null) {
  const perfil = idPerfil || (await obtenerIdPerfilActivo());
  const db = await getDB();
  await db.put('configuracion', {
    clave: `${prefijoQuiz(perfil)}${idEstacion}`,
    valor: true,
    aciertos,
    total,
    actualizado_en: new Date().toISOString(),
  });
  window.dispatchEvent(new CustomEvent(ALBUM_CAMBIO_EVENTO));
  window.dispatchEvent(new CustomEvent(QUIZ_APROBADO_EVENTO, {
    detail: { id_perfil: perfil, id_estacion: Number(idEstacion), aciertos, total },
  }));
}

/* ── Modo demo (para presentaciones: desbloquea todo) ── */

export function modoDemoActivo() {
  try {
    return window.localStorage.getItem(CLAVE_DEMO) === '1';
  } catch {
    return false;
  }
}

export function alternarModoDemo() {
  const nuevo = !modoDemoActivo();
  try {
    if (nuevo) window.localStorage.setItem(CLAVE_DEMO, '1');
    else window.localStorage.removeItem(CLAVE_DEMO);
  } catch {
    /* sin almacenamiento disponible: se ignora */
  }
  window.dispatchEvent(new CustomEvent(ALBUM_CAMBIO_EVENTO));
  return nuevo;
}

/* ── Especies ya mostradas al visitante (para avisar solo las nuevas) ── */

function leerVistas(idPerfil) {
  try {
    const crudo = window.localStorage.getItem(`${prefijoVistas}${idPerfil}`);
    return new Set(crudo ? JSON.parse(crudo) : []);
  } catch {
    return new Set();
  }
}

export function marcarEspeciesVistas(idPerfil, slugs) {
  const vistas = leerVistas(idPerfil);
  slugs.forEach((s) => vistas.add(s));
  try {
    window.localStorage.setItem(`${prefijoVistas}${idPerfil}`, JSON.stringify([...vistas]));
  } catch {
    /* sin almacenamiento disponible: se ignora */
  }
  window.dispatchEvent(new CustomEvent(ALBUM_CAMBIO_EVENTO));
}

/**
 * Estado del álbum para un perfil.
 * { idPerfil, visitadas:Set<id_estacion>, quizAprobados, completadas (visita + quiz),
 *   pendientesQuiz (visitadas sin quiz aprobado), desbloqueadas:Set<slug>,
 *   estacionDeEspecie:Map<slug,id_estacion>, porEstacion:Map<id,{tematicas,sorpresa}>,
 *   nuevas:[slug], demo:boolean, total }
 */
export async function obtenerEstadoAlbum(idPerfil = null) {
  const perfil = idPerfil || (await obtenerIdPerfilActivo());
  const [visitas, semilla, quizPerfil, quizLocal] = await Promise.all([
    obtenerVisitas(perfil),
    obtenerSemilla(perfil),
    obtenerQuizAprobados(perfil),
    /* Si el visitante inició sesión después de jugar como local, sus quizzes siguen valiendo. */
    perfil === PERFIL_LOCAL_ID ? Promise.resolve(new Set()) : obtenerQuizAprobados(PERFIL_LOCAL_ID),
  ]);

  const visitadas = new Set(visitas.map((v) => v.id_estacion));
  /* Una estación sin quiz definido cuenta como aprobada para no bloquear sus especies. */
  const quizAprobados = new Set([...quizPerfil, ...quizLocal]);
  stations.forEach((e) => { if (!tieneQuiz(e.id_estacion)) quizAprobados.add(e.id_estacion); });
  const completadas = new Set([...visitadas].filter((id) => quizAprobados.has(id)));
  const pendientesQuiz = new Set([...visitadas].filter((id) => !quizAprobados.has(id)));
  const porEstacion = repartirEspecies(semilla);

  const estacionDeEspecie = new Map();
  porEstacion.forEach((grupo, id) => {
    [...grupo.tematicas, ...grupo.sorpresa].forEach((slug) => estacionDeEspecie.set(slug, id));
  });

  const demo = modoDemoActivo();
  const desbloqueadas = new Set();
  estacionDeEspecie.forEach((id, slug) => {
    if (demo || completadas.has(id)) desbloqueadas.add(slug);
  });

  const vistas = leerVistas(perfil);
  const nuevas = demo ? [] : [...desbloqueadas].filter((slug) => !vistas.has(slug));

  return {
    idPerfil: perfil,
    visitadas,
    quizAprobados,
    completadas,
    pendientesQuiz,
    desbloqueadas,
    estacionDeEspecie,
    porEstacion,
    nuevas,
    demo,
    total: species.length,
  };
}

/** Cantidad de especies que entrega una estación (temáticas + sorpresa). */
export function contarEspeciesDeEstacion(estado, idEstacion) {
  const grupo = estado.porEstacion.get(idEstacion);
  return grupo ? grupo.tematicas.length + grupo.sorpresa.length : 0;
}
