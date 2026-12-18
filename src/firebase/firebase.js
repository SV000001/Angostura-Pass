/**
 * Inicialización de Firebase para AngosturaPASS.
 * Los valores se leen desde variables VITE_FIREBASE_* en .env.local.
 * Si no se configura .env.local, la aplicación continúa funcionando en modo local.
 */

import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
};

const camposObligatorios = ['apiKey', 'authDomain', 'projectId', 'appId'];
export const firebaseConfigurado = camposObligatorios.every((campo) =>
  Boolean(firebaseConfig[campo]?.trim()),
);

export const firebaseApp = firebaseConfigurado
  ? (getApps().length ? getApp() : initializeApp(firebaseConfig))
  : null;

export const auth = firebaseApp ? getAuth(firebaseApp) : null;
export const firestore = firebaseApp ? getFirestore(firebaseApp) : null;

export function exigirFirebaseConfigurado() {
  if (!firebaseConfigurado || !auth || !firestore) {
    throw new Error(
      'Firebase todavía no está configurado. Completa .env.local y reinicia el servidor de Vite.',
    );
  }
}
