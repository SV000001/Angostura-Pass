/**
 * installPrompt.js — Gestión del banner de instalación PWA
 *
 * - En Android/Chrome: captura el evento `beforeinstallprompt`
 * - En iOS/Safari: detecta el sistema operativo para mostrar instrucciones manuales
 */

let _deferredPrompt = null;

/** Llama a esto en el arranque de la app para capturar el evento de Chrome/Android */
export function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // Evita el mini-infobar automático de Chrome
    _deferredPrompt = e;
    // Disparar evento personalizado para que los componentes reaccionen
    window.dispatchEvent(new CustomEvent('pwa-installable'));
  });
}

/** Muestra el diálogo nativo de instalación de Android/Chrome */
export async function promptInstall() {
  if (!_deferredPrompt) return false;
  _deferredPrompt.prompt();
  const { outcome } = await _deferredPrompt.userChoice;
  _deferredPrompt = null;
  return outcome === 'accepted';
}

/** True si el evento de instalación está disponible (Android/Chrome) */
export function canInstallNatively() {
  return !!_deferredPrompt;
}

/** True si el usuario está en iOS (iPhone / iPad) */
export function isIOS() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    // iPad con iPadOS (se identifica como Mac pero con soporte táctil)
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/** True si la app YA está instalada como PWA (modo standalone) */
export function isInstalledPWA() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}
