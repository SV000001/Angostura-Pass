/**
 * OfflineBanner.jsx — Aviso de modo sin conexión
 *
 * Se muestra automáticamente cuando el navegador detecta que el dispositivo
 * no tiene conexión a internet.
 */

import { useState, useEffect } from 'react';

export default function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline  = () => setOffline(false);

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);

    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      className="offline-banner"
      role="status"
      aria-live="polite"
      aria-label="Modo sin conexión activo"
    >
      📡 Sin conexión — la app funciona normalmente de forma offline
    </div>
  );
}
