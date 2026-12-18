/**
 * QrScan.jsx — Pantalla de escaneo QR.
 * Incluye ErrorBoundary para evitar pantalla en blanco ante cualquier crash.
 */

import { lazy, Suspense, useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { buscarEstacionPorCodigoAsync } from '../services/stationLookup';
import ErrorBoundary from '../components/ErrorBoundary';

const Scanner    = lazy(() => import('../components/Scanner'));
const ManualCode = lazy(() => import('../components/ManualCode'));

export default function QrScan() {
  const navigate = useNavigate();

  const [estado, setEstado]     = useState('scanner'); // 'scanner' | 'error' | 'manual'
  const [errorMsg, setErrorMsg] = useState('');
  const [scannerKey, setScannerKey] = useState(0);

  const abrirEstacion = useCallback(async (valor, metodo) => {
    const estacion = await buscarEstacionPorCodigoAsync(valor);
    if (!estacion) {
      setErrorMsg('No se reconoció ninguna estación de AngosturaPASS. Verifica el QR o usa el código impreso en la señal.');
      setEstado('error');
      return;
    }
    navigate(`/estacion/${estacion.id}`, {
      state: { stationValidated: true, identificationMethod: metodo },
    });
  }, [navigate]);

  const handleQrResult     = useCallback((v) => abrirEstacion(v, 'qr'),     [abrirEstacion]);
  const handleManualResult = useCallback((v) => abrirEstacion(v, 'manual'), [abrirEstacion]);

  const handleCameraError = useCallback((err) => {
    // Filtrar errores normales de "no se detectó QR" (pasan cada frame)
    const s = String(err ?? '');
    if (/NotFoundException|MultiFormat/i.test(s)) return;
    setErrorMsg('No se pudo acceder a la cámara. Verifica los permisos del navegador o usa el ingreso manual.');
    setEstado('error');
  }, []);

  function reintentar() {
    setErrorMsg('');
    setEstado('scanner');
    setScannerKey((k) => k + 1);
  }

  function abrirManual() {
    setEstado('manual'); // desmonta el Scanner limpiamente
  }

  function cerrarManual() {
    reintentar();
  }

  return (
    <div style={{ padding: 'calc(var(--sat) + 8px) 16px calc(var(--nav-h) + var(--sab) + 24px)' }}>

      {/* ── Volver ── */}
      <Link to="/" className="back-btn">← Volver al recorrido</Link>

      {/* ── Hero ── */}
      <div className="screen-hero" style={{
        borderRadius: 'var(--radius-xl)',
        margin: '0 0 16px',
        padding: '24px 20px',
      }}>
        <p className="screen-hero-label">Identificación de estación</p>
        <h1 style={{ fontSize: '1.5rem' }}>📷 Escanear QR</h1>
        <p>Apunta la cámara al código QR de la señal para identificar la estación.</p>
      </div>

      {/* ── Guía de uso ── */}
      <div className="scan-guide">
        <p className="scan-guide-title">¿Cómo funciona?</p>
        {[
          'Ubica el código QR en la señal de la estación.',
          'Enfoca la cámara dentro del recuadro.',
          'La app abrirá automáticamente la ficha.',
        ].map((paso, i) => (
          <div className="scan-guide-step" key={i}>
            <span className="scan-step-num">{i + 1}</span>
            <span>{paso}</span>
          </div>
        ))}
      </div>

      {/* ── Alerta de error ── */}
      {errorMsg && (
        <div className="alert alert-error" role="alert" aria-live="assertive">
          {errorMsg}
        </div>
      )}

      {/* ── Escáner con ErrorBoundary ── */}
      {estado === 'scanner' && (
        <ErrorBoundary
          fallback={
            <div className="alert alert-error">
              ⚠️ No se pudo iniciar la cámara. Usa el ingreso manual o recarga la página.
            </div>
          }
        >
          <Suspense
            fallback={
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ink-soft)' }}>
                <div style={{ fontSize: '2rem', marginBottom: 8 }}>📷</div>
                <p>Preparando cámara…</p>
              </div>
            }
          >
            <Scanner
              key={scannerKey}
              onResult={handleQrResult}
              onError={handleCameraError}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* ── Reintentar cuando hay error ── */}
      {estado === 'error' && (
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={reintentar}
          style={{ marginBottom: 14 }}
        >
          🔄 Intentar de nuevo
        </button>
      )}

      <p style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', textAlign: 'center', margin: '10px 0 14px' }}>
        Si se solicita permiso para usar la cámara, selecciona «Permitir».
      </p>

      {/* ── Separador ── */}
      <div className="scan-or-row">
        <span className="scan-or-line" />
        <span>o si el QR está dañado</span>
        <span className="scan-or-line" />
      </div>

      {/* ── Ingreso manual ── */}
      <button
        type="button"
        className="btn btn-secondary btn-full"
        onClick={abrirManual}
      >
        🔢 Ingresar código manualmente
      </button>

      {/* ── Modal manual ── */}
      {estado === 'manual' && (
        <Suspense fallback={null}>
          <ManualCode
            onConfirm={handleManualResult}
            onClose={cerrarManual}
          />
        </Suspense>
      )}
    </div>
  );
}
