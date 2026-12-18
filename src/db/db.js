/**
 * Base de datos local de AngosturaPASS (IndexedDB, librería idb).
 *
 * v2 agrega perfiles y una cola de operaciones para sincronización Firebase.
 * La migración v1 -> v2 conserva las visitas y sellos existentes y los
 * asigna al perfil local "visitante_local".
 */

import { openDB, unwrap } from 'idb';

const DB_NAME = 'angostura_pass_db';
const DB_VERSION = 2;

export const PERFIL_LOCAL_ID = 'visitante_local';

const PERFIL_LOCAL = {
  id_perfil: PERFIL_LOCAL_ID,
  tipo: 'local',
  nombre: 'Visitante local',
  correo: null,
  proveedor: null,
  creado_en: new Date().toISOString(),
  actualizado_en: new Date().toISOString(),
};

let dbPromise = null;

function crearEsquemaVersion1(db) {
  if (!db.objectStoreNames.contains('estaciones')) {
    db.createObjectStore('estaciones', { keyPath: 'id_estacion' });
  }

  if (!db.objectStoreNames.contains('contenidos')) {
    const contenidos = db.createObjectStore('contenidos', {
      keyPath: 'id_contenido',
    });
    contenidos.createIndex('id_estacion', 'id_estacion', { unique: false });
  }

  if (!db.objectStoreNames.contains('registros_visitas')) {
    const visitas = db.createObjectStore('registros_visitas', {
      keyPath: 'id_registro',
      autoIncrement: true,
    });
    visitas.createIndex('id_estacion', 'id_estacion', { unique: true });
  }

  if (!db.objectStoreNames.contains('sellos')) {
    db.createObjectStore('sellos', { keyPath: 'id_sello' });
  }
}

/**
 * Agrega id_perfil a los registros antiguos dentro de la transacción
 * versionchange. Si una operación falla, IndexedDB aborta la migración y
 * mantiene la versión anterior de la base de datos.
 */
function asignarRegistrosAlPerfilLocal(store) {
  const rawStore = unwrap(store);
  const request = rawStore.openCursor();

  request.onsuccess = () => {
    const cursor = request.result;
    if (!cursor) return;

    const registro = cursor.value;
    if (!registro.id_perfil) {
      cursor.update({
        ...registro,
        id_perfil: PERFIL_LOCAL_ID,
      });
    }
    cursor.continue();
  };
}

function crearEsquemaVersion2(db, transaction) {
  // Perfil local: representa a quienes usan la aplicación sin registrarse.
  if (!db.objectStoreNames.contains('perfiles')) {
    const perfiles = db.createObjectStore('perfiles', { keyPath: 'id_perfil' });
    perfiles.createIndex('tipo', 'tipo', { unique: false });
  }

  // Preferencia del perfil activo. Se mantiene localmente en IndexedDB.
  if (!db.objectStoreNames.contains('configuracion')) {
    db.createObjectStore('configuracion', { keyPath: 'clave' });
  }

  // Cola de operaciones de respaldo para sincronización con Firebase.
  if (!db.objectStoreNames.contains('cola_sincronizacion')) {
    const cola = db.createObjectStore('cola_sincronizacion', {
      keyPath: 'id_operacion',
    });
    cola.createIndex('id_perfil', 'id_perfil', { unique: false });
    cola.createIndex('estado', 'estado', { unique: false });
    cola.createIndex('perfil_estado', ['id_perfil', 'estado'], { unique: false });
  }

  // Registros de visitas: una estación puede visitarse una vez por perfil.
  const visitas = transaction.objectStore('registros_visitas');
  if (visitas.indexNames.contains('id_estacion')) {
    visitas.deleteIndex('id_estacion');
  }
  if (!visitas.indexNames.contains('id_perfil')) {
    visitas.createIndex('id_perfil', 'id_perfil', { unique: false });
  }
  if (!visitas.indexNames.contains('perfil_estacion')) {
    visitas.createIndex(
      'perfil_estacion',
      ['id_perfil', 'id_estacion'],
      { unique: true },
    );
  }

  // Sellos: también quedan separados por perfil. La clave primaria histórica
  // de los sellos locales se conserva para no reescribir ni perder sus claves.
  const sellos = transaction.objectStore('sellos');
  if (!sellos.indexNames.contains('id_perfil')) {
    sellos.createIndex('id_perfil', 'id_perfil', { unique: false });
  }
  if (!sellos.indexNames.contains('perfil_estacion')) {
    sellos.createIndex(
      'perfil_estacion',
      ['id_perfil', 'id_estacion'],
      { unique: true },
    );
  }

  // Los datos existentes de v1 pasan al perfil local; no se eliminan.
  asignarRegistrosAlPerfilLocal(visitas);
  asignarRegistrosAlPerfilLocal(sellos);

  // Los writes se ejecutan directamente en la transacción de actualización.
  const rawPerfiles = unwrap(transaction.objectStore('perfiles'));
  rawPerfiles.put(PERFIL_LOCAL);

  const rawConfiguracion = unwrap(transaction.objectStore('configuracion'));
  rawConfiguracion.put({
    clave: 'perfil_activo',
    valor: PERFIL_LOCAL_ID,
    actualizado_en: new Date().toISOString(),
  });
}

export async function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, _newVersion, transaction) {
        if (oldVersion < 1) {
          crearEsquemaVersion1(db);
        }

        if (oldVersion < 2) {
          crearEsquemaVersion2(db, transaction);
        }
      },
    })
      .then(async (db) => {
        // Libera la conexión si otra pestaña actualiza el esquema en el futuro.
        db.addEventListener('versionchange', () => {
          db.close();
          dbPromise = null;
        });

        // Protección adicional para instalaciones nuevas o bases recuperadas.
        const perfilLocal = await db.get('perfiles', PERFIL_LOCAL_ID);
        if (!perfilLocal) {
          await db.put('perfiles', PERFIL_LOCAL);
        }

        const perfilActivo = await db.get('configuracion', 'perfil_activo');
        if (!perfilActivo) {
          await db.put('configuracion', {
            clave: 'perfil_activo',
            valor: PERFIL_LOCAL_ID,
            actualizado_en: new Date().toISOString(),
          });
        }

        return db;
      })
      .catch((error) => {
        dbPromise = null;
        throw error;
      });
  }

  return dbPromise;
}
