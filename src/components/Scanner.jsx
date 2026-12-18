/**
 * Scanner.jsx — Lector QR robusto compatible con React StrictMode.
 *
 * Estrategia:
 *  - Usa Html5QrcodeScanner (API de alto nivel, más estable).
 *  - Limpia el contenido del div antes de inicializar para evitar duplicados.
 *  - Un flag de módulo (scannerInstance) evita que StrictMode doble-monte
 *    cree dos streams simultáneos.
 */

import { useEffect, useRef } from 'react';
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode';

const ELEMENT_ID = 'qr-reader-uniq';

export default function Scanner({ onResult, onError }) {
  const onResultRef = useRef(onResult);
  const onErrorRef  = useRef(onError);
  const mountedRef  = useRef(false); // guard contra doble montaje StrictMode

  // Mantener callbacks frescos sin reiniciar el escáner
  useEffect(() => {
    onResultRef.current = onResult;
    onErrorRef.current  = onError;
  }, [onResult, onError]);

  useEffect(() => {
    // Guard: si ya existe una instancia activa (StrictMode monta dos veces)
    // saltamos la segunda inicialización
    if (mountedRef.current) return;
    mountedRef.current = true;

    // Limpiar cualquier contenido residual del div antes de inicializar
    const container = document.getElementById(ELEMENT_ID);
    if (container) container.innerHTML = '';

    let scanner = null;
    let escaneado = false;

    try {
      scanner = new Html5QrcodeScanner(
        ELEMENT_ID,
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
          videoConstraints: { facingMode: { ideal: 'environment' } },
          aspectRatio: 1.0,
          showTorchButtonIfSupported: true,
          showZoomSliderIfSupported: false,
          rememberLastUsedCamera: false,
        },
        /* verbose= */ false
      );

      scanner.render(
        // Éxito
        (texto) => {
          if (escaneado) return;
          escaneado = true;
          scanner?.clear().catch(() => {}).finally(() => {
            onResultRef.current?.(texto);
          });
        },
        // Error por fotograma — solo notificar fallos reales de cámara
        (err) => {
          const s = String(err ?? '');
          if (
            /permission|notallowed|notfound|notreadable|overconstrained|secure context/i.test(s)
          ) {
            onErrorRef.current?.(s);
          }
        }
      );
    } catch (err) {
      mountedRef.current = false;
      onErrorRef.current?.(String(err?.message ?? err));
    }

    // Cleanup al desmontar el componente
    return () => {
      mountedRef.current = false;
      if (scanner && !escaneado) {
        scanner.clear().catch(() => {});
      }
      scanner = null;
    };
  }, []); // sin dependencias — solo monta/desmonta una vez por ciclo de vida real

  return (
    <div className="scanner-wrapper">
      <div id={ELEMENT_ID} />
    </div>
  );
}
