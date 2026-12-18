import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { browserLocalPersistence, getRedirectResult, onAuthStateChanged, setPersistence } from 'firebase/auth';
import { auth, firebaseConfigurado } from '../firebase/firebase';
import { registrarPerfilCuenta, obtenerPerfilActivo, usarPerfilLocal } from '../services/profileService';
import { cerrarSesionFirebase, traducirErrorAuth } from '../services/authService';
import { obtenerEstadoRespaldo, sincronizarPasaporte, combinarProgresoLocalConCuenta } from '../services/syncService';
import { VISITA_REGISTRADA_EVENTO, QUIZ_APROBADO_EVENTO } from '../services/appEvents';

import { AuthContext } from './authContext';

const ESTADO_LOCAL = {
  status: 'local',
  pendingCount: 0,
  lastSyncAt: null,
  error: null,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [syncState, setSyncState] = useState(ESTADO_LOCAL);
  const syncLock = useRef(false);
  const syncSolicitadaDuranteProceso = useRef(false);
  const inicializacionAuthRef = useRef(null);

  const ejecutarSincronizacion = useCallback(async (uid) => {
    if (!uid || !firebaseConfigurado) return null;
    if (syncLock.current) {
      // Si se registra otra visita durante un lote, ejecuta un segundo ciclo
      // al terminar el actual en lugar de dejar la operación sin intentar.
      syncSolicitadaDuranteProceso.current = true;
      return null;
    }

    syncLock.current = true;
    let ultimoResultado = null;
    try {
      do {
        syncSolicitadaDuranteProceso.current = false;
        setSyncState((previous) => ({ ...previous, status: 'syncing', error: null }));

        try {
          ultimoResultado = await sincronizarPasaporte(uid);
          const estado = await obtenerEstadoRespaldo(uid);
          if (ultimoResultado?.status === 'offline') {
            setSyncState({
              status: 'pending',
              pendingCount: estado.pendingCount,
              lastSyncAt: estado.lastSyncAt,
              error: null,
            });
          } else {
            setSyncState({
              status: estado.pendingCount > 0 ? 'pending' : 'synced',
              pendingCount: estado.pendingCount,
              lastSyncAt: estado.lastSyncAt || ultimoResultado?.syncedAt || null,
              error: null,
            });
          }
        } catch (error) {
          let estado = { pendingCount: 0, lastSyncAt: null };
          try {
            estado = await obtenerEstadoRespaldo(uid);
          } catch {
            // La información de estado es secundaria: conservamos el error original.
          }
          setSyncState({
            status: 'error',
            pendingCount: estado.pendingCount,
            lastSyncAt: estado.lastSyncAt,
            error: error?.message || 'No se pudo respaldar el pasaporte.',
          });
          break;
        }
      } while (
        syncSolicitadaDuranteProceso.current
        && (typeof navigator === 'undefined' || navigator.onLine !== false)
      );
      return ultimoResultado;
    } finally {
      syncLock.current = false;
    }
  }, []);

  useEffect(() => {
    let vigente = true;
    let unsubscribe = null;
    let cadenaInicializacion = Promise.resolve();

    async function inicializar() {
      if (!firebaseConfigurado || !auth) {
        try {
          await usarPerfilLocal();
        } catch (error) {
          console.error('No se pudo activar el perfil local:', error);
        }
        if (vigente) {
          setUser(null);
          setSyncState(ESTADO_LOCAL);
          setAuthLoading(false);
        }
        return;
      }

      // React StrictMode ejecuta el ciclo de efectos dos veces en desarrollo.
      // Compartimos la inicialización para no procesar el redirect de Google dos veces.
      if (!inicializacionAuthRef.current) {
        inicializacionAuthRef.current = (async () => {
          let errorRedirect = null;
          try {
            await setPersistence(auth, browserLocalPersistence);
          } catch (error) {
            console.warn('No se pudo establecer la persistencia local de Firebase Auth:', error);
          }

          try {
            await getRedirectResult(auth);
          } catch (error) {
            errorRedirect = traducirErrorAuth(error);
          }
          return errorRedirect;
        })();
      }

      const errorRedirect = await inicializacionAuthRef.current;
      if (errorRedirect && vigente) setAuthError(errorRedirect);
      if (!vigente) return;
      unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        // Serializa las actualizaciones para evitar que un callback antiguo
        // termine después de uno más reciente durante el montaje de React StrictMode.
        cadenaInicializacion = cadenaInicializacion.then(async () => {
          if (!vigente) return;

          if (firebaseUser) {
            await registrarPerfilCuenta({
              uid: firebaseUser.uid,
              email: firebaseUser.email || null,
              displayName: firebaseUser.displayName || null,
              providerId: firebaseUser.providerData?.[0]?.providerId || 'password',
            });
            if (!vigente) return;
            setUser(firebaseUser);
            setAuthError(null);
            setAuthLoading(false);
            await ejecutarSincronizacion(firebaseUser.uid);
          } else {
            // Cerrar sesión de Firebase no debe cambiar el pasaporte seleccionado.
            // Si el perfil activo pertenece a una cuenta, se conserva en IndexedDB:
            // el usuario mantiene su progreso en este dispositivo y las visitas nuevas
            // quedan en cola para sincronizarse cuando vuelva a iniciar sesión.
            // En una instalación sin cuenta previa, obtenerPerfilActivo conserva
            // automáticamente el perfil local visitante_local.
            await obtenerPerfilActivo();
            if (!vigente) return;
            setUser(null);
            setSyncState(ESTADO_LOCAL);
            setAuthLoading(false);
          }
        }).catch((error) => {
          console.error('Error al restaurar la sesión de AngosturaPASS:', error);
          if (vigente) setAuthLoading(false);
        });
      });
    }

    inicializar();
    return () => {
      vigente = false;
      if (unsubscribe) unsubscribe();
    };
  }, [ejecutarSincronizacion]);

  useEffect(() => {
    if (!user) return undefined;

    const sincronizar = () => {
      if (typeof navigator === 'undefined' || navigator.onLine) {
        ejecutarSincronizacion(user.uid);
      } else {
        obtenerEstadoRespaldo(user.uid).then((estado) => {
          setSyncState({ ...estado, status: 'pending', error: null });
        }).catch(() => {
          setSyncState((previous) => ({ ...previous, status: 'pending' }));
        });
      }
    };

    const alVolverOnline = () => sincronizar();
    const alRegistrarVisita = () => sincronizar();
    const alAprobarQuiz = () => sincronizar();
    const alVolverVisible = () => {
      if (document.visibilityState === 'visible') sincronizar();
    };

    window.addEventListener('online', alVolverOnline);
    window.addEventListener(VISITA_REGISTRADA_EVENTO, alRegistrarVisita);
    window.addEventListener(QUIZ_APROBADO_EVENTO, alAprobarQuiz);
    document.addEventListener('visibilitychange', alVolverVisible);
    window.addEventListener('focus', sincronizar);

    return () => {
      window.removeEventListener('online', alVolverOnline);
      window.removeEventListener(VISITA_REGISTRADA_EVENTO, alRegistrarVisita);
      window.removeEventListener(QUIZ_APROBADO_EVENTO, alAprobarQuiz);
      document.removeEventListener('visibilitychange', alVolverVisible);
      window.removeEventListener('focus', sincronizar);
    };
  }, [user, ejecutarSincronizacion]);

  const cerrarSesion = useCallback(async () => {
    if (!firebaseConfigurado) return;
    await cerrarSesionFirebase();
    // onAuthStateChanged cambia automáticamente al perfil local.
  }, []);

  const combinarProgresoLocal = useCallback(async () => {
    if (!user) throw new Error('Inicia sesión para vincular el progreso local.');
    const resultado = await combinarProgresoLocalConCuenta(user.uid);
    const estado = await obtenerEstadoRespaldo(user.uid);
    setSyncState({
      status: resultado.status === 'synced' ? 'synced' : 'pending',
      pendingCount: estado.pendingCount,
      lastSyncAt: estado.lastSyncAt || resultado.syncedAt || null,
      error: resultado.error || null,
    });
    return resultado;
  }, [user]);

  const value = useMemo(() => ({
    user,
    authLoading,
    authError,
    limpiarErrorAuth: () => setAuthError(null),
    firebaseConfigurado,
    syncState,
    sincronizarAhora: () => ejecutarSincronizacion(user?.uid),
    combinarProgresoLocal,
    cerrarSesion,
  }), [
    user,
    authLoading,
    authError,
    syncState,
    ejecutarSincronizacion,
    combinarProgresoLocal,
    cerrarSesion,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

