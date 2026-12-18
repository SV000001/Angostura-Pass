/**
 * InstallBanner.jsx — Banner de instalación PWA
 *
 * - Android / Chrome : muestra botón "Instalar" que dispara el prompt nativo
 * - iOS / Safari     : muestra instrucciones para "Agregar a inicio"
 * - Si ya está instalada como PWA, no se muestra nada
 */

import { useState, useEffect } from 'react';
import {
  canInstallNatively,
  promptInstall,
  isIOS,
  isInstalledPWA,
} from '../services/installPrompt';

export default function InstallBanner() {
  const [modo, setModo] = useState(() => {
    if (isInstalledPWA()) return null;
    if (isIOS()) return 'ios';
    return canInstallNatively() ? 'android' : null;
  });
  const [descartado, setDescartado] = useState(false);

  useEffect(() => {
    if (isInstalledPWA()) return undefined;

    function onInstallable() {
      setModo('android');
      setDescartado(false);
    }

    window.addEventListener('pwa-installable', onInstallable);
    return () => window.removeEventListener('pwa-installable', onInstallable);
  }, []);

  const visible = Boolean(modo) && !descartado;
  if (!visible) return null;

  async function handleInstall() {
    const aceptado = await promptInstall();
    if (aceptado) setDescartado(true);
  }

  return (
    <div className="install-banner" role="banner" aria-label="Instalar aplicación">
      <span style={{ fontSize: '1.5rem' }}>📲</span>

      <div className="install-banner-text">
        <p className="install-banner-title">Instala AngosturaPASS</p>
        {modo === 'ios' ? (
          <p className="install-banner-sub">
            Toca <strong>Compartir</strong> (↑) → <strong>Agregar al inicio</strong>
          </p>
        ) : (
          <p className="install-banner-sub">
            Guarda la app en tu dispositivo para usarla sin internet
          </p>
        )}
      </div>

      <div className="install-banner-actions">
        {modo === 'android' && (
          <button
            className="btn btn-primary"
            onClick={handleInstall}
            aria-label="Instalar aplicación en este dispositivo"
          >
            Instalar
          </button>
        )}
        <button
          className="btn btn-secondary"
          onClick={() => setDescartado(true)}
          aria-label="Cerrar aviso de instalación"
          style={{ background: 'transparent', color: 'white', borderColor: 'rgba(255,255,255,0.5)' }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
