import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../context/useAuth';
import { firebaseConfigurado, firestore } from '../firebase/firebase';

/**
 * Protege visualmente /admin con la sesión de Firebase y el documento
 * admins/{uid}. La seguridad real de las operaciones remotas se aplica
 * nuevamente en firestore.rules.
 */
export default function AdminRoute({ children }) {
  const { user, authLoading } = useAuth();
  const uid = user?.uid ?? null;
  const [reintento, setReintento] = useState(0);
  const [acceso, setAcceso] = useState({
    uid: null,
    reintento: -1,
    estado: 'verificando',
  });

  useEffect(() => {
    // Los estados de configuración y sesión se derivan durante el render.
    // El efecto solamente se suscribe a Firestore cuando ya existe un UID.
    if (authLoading || !firebaseConfigurado || !firestore || !uid) {
      return undefined;
    }

    let vigente = true;

    // Escucha el documento para reflejar también una revocación de permisos
    // (activo=false o eliminación del documento) sin tener que recargar.
    const referenciaAdmin = doc(firestore, 'admins', uid);
    const detenerEscucha = onSnapshot(
      referenciaAdmin,
      (snapshot) => {
        if (!vigente) return;
        const datos = snapshot.exists() ? snapshot.data() : null;
        const autorizado = datos?.rol === 'admin' && datos?.activo === true;
        setAcceso({
          uid,
          reintento,
          estado: autorizado ? 'autorizado' : 'denegado',
        });
      },
      (error) => {
        console.error('No se pudo verificar el permiso de administrador:', error);
        if (!vigente) return;
        setAcceso({
          uid,
          reintento,
          estado: error?.code === 'permission-denied' ? 'denegado' : 'error',
        });
      },
    );

    return () => {
      vigente = false;
      detenerEscucha();
    };
  }, [uid, authLoading, reintento]);

  const panelEstado = (titulo, mensaje, accion = null) => (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '24px',
        background: '#f5f7f4',
      }}
    >
      <section
        style={{
          width: 'min(100%, 520px)',
          padding: '28px',
          borderRadius: '18px',
          background: '#fff',
          boxShadow: '0 8px 30px rgba(0,0,0,.08)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: '2rem', marginBottom: '12px' }} aria-hidden="true">
          🔐
        </div>
        <h1 style={{ margin: '0 0 10px', fontSize: '1.45rem', color: '#1f3528' }}>
          {titulo}
        </h1>
        <p style={{ margin: '0 0 22px', lineHeight: 1.55, color: '#536158' }}>
          {mensaje}
        </p>
        {accion}
        <p style={{ marginTop: '18px' }}>
          <Link to="/" style={{ color: '#27633f' }}>Volver a AngosturaPASS</Link>
        </p>
      </section>
    </main>
  );

  if (authLoading) {
    return panelEstado(
      'Verificando sesión',
      'Estamos comprobando tu sesión de Firebase…',
    );
  }

  if (!firebaseConfigurado || !firestore) {
    return panelEstado(
      'Firebase no está configurado',
      'Completa las variables VITE_FIREBASE_* en .env.local y reinicia el servidor antes de abrir el panel administrativo.',
    );
  }

  if (!uid) {
    return panelEstado(
      'Inicia sesión para continuar',
      'El panel administrativo requiere una cuenta de Firebase autorizada. Inicia sesión y vuelve a abrir esta sección.',
      <Link to="/pasaporte" className="btn btn-primary">
        Ir a Mi Pasaporte para iniciar sesión
      </Link>,
    );
  }

  // Evita mostrar brevemente el panel anterior cuando cambia la sesión
  // o cuando se solicita una nueva comprobación de permisos.
  if (
    acceso.uid !== uid
    || acceso.reintento !== reintento
    || acceso.estado === 'verificando'
  ) {
    return panelEstado(
      'Verificando acceso',
      'Estamos comprobando tu sesión y tus permisos de administrador…',
    );
  }

  if (acceso.estado === 'denegado') {
    return panelEstado(
      'Acceso administrativo denegado',
      'La cuenta no tiene un documento admins/{uid} válido con rol = "admin" y activo = true.',
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => setReintento((valor) => valor + 1)}
      >
        Volver a comprobar
      </button>,
    );
  }

  if (acceso.estado === 'error') {
    return panelEstado(
      'No se pudieron verificar los permisos',
      'Comprueba la conexión a Internet y las reglas de Firestore. El panel permanece bloqueado hasta validar los permisos.',
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => setReintento((valor) => valor + 1)}
      >
        Reintentar
      </button>,
    );
  }

  if (acceso.estado !== 'autorizado') {
    return panelEstado('Acceso bloqueado', 'No se pudo confirmar la autorización administrativa.');
  }

  return children;
}
