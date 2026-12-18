/** Operaciones de autenticación de Firebase. No almacena contraseñas localmente. */

import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, exigirFirebaseConfigurado } from '../firebase/firebase';

const proveedorGoogle = new GoogleAuthProvider();
proveedorGoogle.setCustomParameters({ prompt: 'select_account' });

async function prepararAutenticacion() {
  exigirFirebaseConfigurado();
  // Mantiene la sesión entre cierres de la PWA y reaperturas del navegador.
  await setPersistence(auth, browserLocalPersistence);
}

export async function registrarConCorreo({ email, password, nombre = '' }) {
  await prepararAutenticacion();
  const credencial = await createUserWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password,
  );

  if (nombre.trim()) {
    await updateProfile(credencial.user, { displayName: nombre.trim() });
  }

  return credencial.user;
}

export async function iniciarSesionConCorreo({ email, password }) {
  await prepararAutenticacion();
  const credencial = await signInWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password,
  );
  return credencial.user;
}

/**
 * Se usa redirect y no popup porque AngosturaPASS es una PWA móvil.
 * Al regresar, AuthProvider detecta la sesión mediante onAuthStateChanged.
 */
export async function iniciarSesionConGoogle() {
  await prepararAutenticacion();
  await signInWithRedirect(auth, proveedorGoogle);
}

export async function restablecerContrasena(email) {
  await prepararAutenticacion();
  if (!email?.trim()) {
    throw new Error('Escribe tu correo electrónico para enviar el enlace de recuperación.');
  }
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function cerrarSesionFirebase() {
  exigirFirebaseConfigurado();
  await signOut(auth);
}

export function traducirErrorAuth(error) {
  const codigo = error?.code || '';
  const mensajes = {
    'auth/email-already-in-use': 'Este correo ya tiene una cuenta. Prueba iniciar sesión.',
    'auth/invalid-email': 'El correo electrónico no tiene un formato válido.',
    'auth/weak-password': 'La contraseña es demasiado débil. Utiliza al menos 6 caracteres.',
    'auth/invalid-credential': 'El correo o la contraseña no son correctos.',
    'auth/user-disabled': 'Esta cuenta está deshabilitada.',
    'auth/too-many-requests': 'Hubo demasiados intentos. Espera un momento y vuelve a intentarlo.',
    'auth/network-request-failed': 'No se pudo conectar. Comprueba tu conexión a Internet.',
    'auth/operation-not-allowed': 'Este método de acceso no está habilitado en Firebase.',
    'auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase Authentication.',
    'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Intenta nuevamente.',
    'auth/cancelled-popup-request': 'Se canceló la solicitud de acceso.',
    'auth/account-exists-with-different-credential': 'Ya existe una cuenta con este correo mediante otro método de acceso.',
  };

  return mensajes[codigo] || error?.message || 'No se pudo completar la autenticación.';
}
