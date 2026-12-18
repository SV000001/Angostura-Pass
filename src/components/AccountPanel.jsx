import { useEffect, useState } from 'react';
import { useAuth } from '../context/useAuth';
import {
  iniciarSesionConCorreo,
  iniciarSesionConGoogle,
  registrarConCorreo,
  restablecerContrasena,
  traducirErrorAuth,
} from '../services/authService';
import { contarProgresoLocalPendiente } from '../services/syncService';
import { PERFIL_CAMBIO_EVENTO, obtenerPerfilActivo, usarPerfilLocal } from '../services/profileService';
import './AccountPanel.css';

function formatoFecha(value) {
  if (!value) return 'Aún no hay un respaldo confirmado';
  const fecha = new Date(value);
  if (Number.isNaN(fecha.getTime())) return 'Aún no hay un respaldo confirmado';
  return fecha.toLocaleString('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const ESTADOS_SYNC = {
  local: { label: 'Solo en este dispositivo', icon: '📱', clase: 'local' },
  syncing: { label: 'Respaldando progreso…', icon: '⏳', clase: 'syncing' },
  synced: { label: 'Respaldo actualizado', icon: '☁️', clase: 'synced' },
  pending: { label: 'Respaldo pendiente', icon: '↗️', clase: 'pending' },
  error: { label: 'No se pudo completar el respaldo', icon: '⚠️', clase: 'error' },
};

export default function AccountPanel() {
  const {
    user,
    authLoading,
    authError,
    limpiarErrorAuth,
    firebaseConfigurado,
    syncState,
    sincronizarAhora,
    combinarProgresoLocal,
    cerrarSesion,
  } = useAuth();

  const [modo, setModo] = useState('register');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [visitasLocalesPendientes, setVisitasLocalesPendientes] = useState(0);
  const [perfilActivo, setPerfilActivo] = useState(null);

  useEffect(() => {
    let vigente = true;

    async function actualizarPerfilActivo() {
      try {
        const perfil = await obtenerPerfilActivo();
        if (!vigente) return;
        setPerfilActivo(perfil);
        if (!user && perfil?.tipo === 'cuenta') {
          setModo('login');
          setEmail((actual) => actual || perfil.correo || '');
        }
      } catch (error) {
        console.error('No se pudo consultar el perfil activo:', error);
      }
    }

    actualizarPerfilActivo();
    window.addEventListener(PERFIL_CAMBIO_EVENTO, actualizarPerfilActivo);
    return () => {
      vigente = false;
      window.removeEventListener(PERFIL_CAMBIO_EVENTO, actualizarPerfilActivo);
    };
  }, [user]);

  useEffect(() => {
    let vigente = true;

    async function actualizarPendientes() {
      if (!user) {
        if (vigente) setVisitasLocalesPendientes(0);
        return;
      }
      try {
        const cantidad = await contarProgresoLocalPendiente(user.uid);
        if (vigente) setVisitasLocalesPendientes(cantidad);
      } catch (error) {
        console.error('No se pudo revisar el progreso local pendiente de vincular:', error);
      }
    }

    actualizarPendientes();
    window.addEventListener(PERFIL_CAMBIO_EVENTO, actualizarPendientes);
    return () => {
      vigente = false;
      window.removeEventListener(PERFIL_CAMBIO_EVENTO, actualizarPendientes);
    };
  }, [user]);

  async function handleSubmit(event) {
    event.preventDefault();
    setOcupado(true);
    setMensaje(null);

    try {
      if (modo === 'register') {
        await registrarConCorreo({ email, password, nombre });
        setMensaje({ tipo: 'success', texto: 'Cuenta creada. Tu sesión se está preparando.' });
      } else {
        await iniciarSesionConCorreo({ email, password });
        setMensaje({ tipo: 'success', texto: 'Sesión iniciada correctamente.' });
      }
      setPassword('');
    } catch (error) {
      setMensaje({ tipo: 'error', texto: traducirErrorAuth(error) });
    } finally {
      setOcupado(false);
    }
  }

  async function handleGoogle() {
    setOcupado(true);
    setMensaje(null);
    try {
      await iniciarSesionConGoogle();
    } catch (error) {
      setMensaje({ tipo: 'error', texto: traducirErrorAuth(error) });
      setOcupado(false);
    }
  }

  async function handlePasswordReset() {
    setOcupado(true);
    setMensaje(null);
    try {
      await restablecerContrasena(email);
      setMensaje({
        tipo: 'success',
        texto: 'Si el correo corresponde a una cuenta, recibirás instrucciones para restablecer la contraseña.',
      });
    } catch (error) {
      setMensaje({ tipo: 'error', texto: traducirErrorAuth(error) });
    } finally {
      setOcupado(false);
    }
  }

  async function handleCombinar() {
    setOcupado(true);
    setMensaje(null);
    try {
      const resultado = await combinarProgresoLocal();
      setMensaje({
        tipo: resultado.status === 'synced' ? 'success' : 'info',
        texto: resultado.status === 'synced'
          ? 'El progreso local se vinculó y se respaldó correctamente.'
          : 'El progreso local se vinculó a la cuenta en este dispositivo. El respaldo remoto queda pendiente hasta recuperar o estabilizar la conexión.',
      });
      const cantidad = await contarProgresoLocalPendiente(user.uid);
      setVisitasLocalesPendientes(cantidad);
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error?.message || 'No se pudo vincular el progreso local.' });
    } finally {
      setOcupado(false);
    }
  }

  async function handleSync() {
    setOcupado(true);
    setMensaje(null);
    try {
      const resultado = await sincronizarAhora();
      if (resultado?.status === 'offline') {
        setMensaje({ tipo: 'info', texto: 'No hay conexión. El pasaporte permanece guardado localmente y se respaldará al recuperar Internet.' });
      } else if (resultado) {
        setMensaje({ tipo: 'success', texto: 'El respaldo del pasaporte se actualizó correctamente.' });
      }
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error?.message || 'No se pudo iniciar la sincronización.' });
    } finally {
      setOcupado(false);
    }
  }

  async function handleLogout() {
    setOcupado(true);
    setMensaje(null);
    try {
      await cerrarSesion();
      setMensaje({ tipo: 'info', texto: 'Sesión cerrada. El pasaporte de esta cuenta permanece seleccionado y disponible en este dispositivo.' });
    } catch (error) {
      setMensaje({ tipo: 'error', texto: traducirErrorAuth(error) });
    } finally {
      setOcupado(false);
    }
  }

  async function handleUsarPerfilLocal() {
    setOcupado(true);
    setMensaje(null);
    try {
      await usarPerfilLocal();
      setPerfilActivo(await obtenerPerfilActivo());
      setMensaje({
        tipo: 'success',
        texto: 'Ahora estás usando el pasaporte de visitante. El progreso de la cuenta permanece guardado por separado en este dispositivo.',
      });
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error?.message || 'No se pudo cambiar al pasaporte de visitante.' });
    } finally {
      setOcupado(false);
    }
  }

  if (authLoading) {
    return (
      <section className="account-card" aria-live="polite">
        <p className="account-muted">Comprobando la sesión…</p>
      </section>
    );
  }

  if (!firebaseConfigurado) {
    return (
      <section className="account-card">
        <div className="account-heading-row">
          <span className="account-heading-icon" aria-hidden="true">☁️</span>
          <div>
            <p className="account-eyebrow">Respaldo opcional</p>
            <h2 className="account-title">Protege tu progreso</h2>
          </div>
        </div>
        <p className="account-description">
          El recorrido sigue disponible sin cuenta. Para activar el registro y el respaldo, falta completar la configuración de Firebase en <code>.env.local</code>.
        </p>
        <p className="account-small-note">El progreso actual continúa guardado localmente en este dispositivo.</p>
      </section>
    );
  }

  if (user) {
    const estado = ESTADOS_SYNC[syncState.status] || ESTADOS_SYNC.pending;
    const nombreVisible = user.displayName || user.email || 'Visitante registrado';

    return (
      <section className="account-card">
        <div className="account-heading-row">
          <span className="account-heading-icon" aria-hidden="true">🛡️</span>
          <div>
            <p className="account-eyebrow">Cuenta de AngosturaPASS</p>
            <h2 className="account-title">Tu progreso está protegido</h2>
          </div>
        </div>

        <div className="account-user-row">
          <span className="account-avatar" aria-hidden="true">
            {nombreVisible.charAt(0).toUpperCase()}
          </span>
          <div className="account-user-details">
            <strong>{nombreVisible}</strong>
            {user.email && <span>{user.email}</span>}
          </div>
        </div>

        <div className={`account-sync-state ${estado.clase}`} role="status">
          <span aria-hidden="true">{estado.icon}</span>
          <div>
            <strong>{estado.label}</strong>
            <small>
              {syncState.pendingCount > 0
                ? `${syncState.pendingCount} operación(es) pendiente(s)`
                : `Último respaldo: ${formatoFecha(syncState.lastSyncAt)}`}
            </small>
          </div>
        </div>

        {syncState.error && (
          <p className="account-message error" role="alert">{syncState.error}</p>
        )}

        {authError && (
          <p className="account-message error" role="alert">{authError}</p>
        )}

        {visitasLocalesPendientes > 0 && (
          <div className="account-merge-box">
            <strong>Encontramos progreso de visitante en este dispositivo.</strong>
            <p>
              Hay {visitasLocalesPendientes} estación(es) local(es) que todavía no están incluidas en esta cuenta. Puedes unirlas sin borrar el pasaporte local.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={handleCombinar}
              disabled={ocupado}
            >
              {ocupado ? 'Vinculando…' : 'Unir progreso local a mi cuenta'}
            </button>
          </div>
        )}

        {mensaje && (
          <p className={`account-message ${mensaje.tipo}`} role="status">{mensaje.texto}</p>
        )}

        <div className="account-actions">
          <button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={handleSync}
            disabled={ocupado || syncState.status === 'syncing'}
          >
            {syncState.status === 'syncing' ? 'Respaldando…' : 'Sincronizar ahora'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-full"
            onClick={handleLogout}
            disabled={ocupado}
          >
            Cerrar sesión
          </button>
        </div>
        <p className="account-small-note">
          Al cerrar sesión, tus datos de esta cuenta permanecen en el dispositivo. El modo visitante mantiene su propio pasaporte separado.
        </p>
      </section>
    );
  }

  return (
    <section className="account-card">
      <div className="account-heading-row">
        <span className="account-heading-icon" aria-hidden="true">☁️</span>
        <div>
          <p className="account-eyebrow">Respaldo opcional</p>
          <h2 className="account-title">Protege tu progreso</h2>
        </div>
      </div>
      <p className="account-description">
        Puedes recorrer sin registrarte. Crea una cuenta para recuperar tus estaciones y sellos si cambias o pierdes tu teléfono.
      </p>

      {perfilActivo?.tipo === 'cuenta' && (
        <div className="account-profile-retained" role="status">
          <strong>Pasaporte de cuenta conservado en este dispositivo</strong>
          <p>
            La sesión está cerrada, pero el progreso de {perfilActivo.correo || perfilActivo.nombre || 'esta cuenta'} sigue seleccionado y disponible localmente.
            Las nuevas visitas quedarán pendientes de respaldo hasta que vuelvas a iniciar sesión.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={handleUsarPerfilLocal}
            disabled={ocupado}
          >
            {ocupado ? 'Cambiando…' : 'Cambiar al pasaporte de visitante'}
          </button>
        </div>
      )}

      <div className="account-mode-switch" role="group" aria-label="Tipo de acceso">
        <button
          type="button"
          className={modo === 'register' ? 'active' : ''}
          onClick={() => { setModo('register'); setMensaje(null); }}
        >
          Crear cuenta
        </button>
        <button
          type="button"
          className={modo === 'login' ? 'active' : ''}
          onClick={() => { setModo('login'); setMensaje(null); }}
        >
          Iniciar sesión
        </button>
      </div>

      <form className="account-form" onSubmit={handleSubmit}>
        {modo === 'register' && (
          <label className="account-field">
            <span>Nombre (opcional)</span>
            <input
              type="text"
              autoComplete="name"
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
              maxLength={80}
              placeholder="Cómo quieres aparecer"
            />
          </label>
        )}
        <label className="account-field">
          <span>Correo electrónico</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            placeholder="nombre@correo.com"
          />
        </label>
        <label className="account-field">
          <span>Contraseña</span>
          <input
            type="password"
            autoComplete={modo === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={6}
            placeholder="Mínimo 6 caracteres"
          />
        </label>
        <button type="submit" className="btn btn-primary btn-full" disabled={ocupado}>
          {ocupado
            ? 'Procesando…'
            : modo === 'register' ? 'Crear cuenta con correo' : 'Entrar con correo'}
        </button>
      </form>

      {modo === 'login' && (
        <button
          type="button"
          className="account-text-button"
          onClick={handlePasswordReset}
          disabled={ocupado || !email.trim()}
        >
          ¿Olvidaste tu contraseña? Enviar recuperación al correo
        </button>
      )}

      <div className="account-or"><span>o</span></div>
      <button
        type="button"
        className="btn btn-secondary btn-full account-google-button"
        onClick={handleGoogle}
        disabled={ocupado}
      >
        <span className="google-g" aria-hidden="true">G</span>
        Continuar con Google
      </button>

      {(mensaje || authError) && (
        <p className={`account-message ${mensaje?.tipo || 'error'}`} role="status">
          {mensaje?.texto || authError}
          {authError && !mensaje && (
            <button type="button" className="account-text-button" onClick={limpiarErrorAuth}>Cerrar aviso</button>
          )}
        </p>
      )}
      <p className="account-small-note">
        La cuenta es opcional. Sin registro, las visitas y sellos se guardan solo en este dispositivo.
      </p>
    </section>
  );
}
