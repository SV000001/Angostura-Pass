import { useState, useEffect } from 'react';
import useStations from '../hooks/useStations';
import { obtenerSellos } from '../services/visitService';
import { PERFIL_CAMBIO_EVENTO } from '../services/profileService';
import AccountPanel from '../components/AccountPanel';

export default function Passport() {
  const { stations } = useStations();
  const [sellos, setSellos]     = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;

    async function cargarSellos() {
      setCargando(true);
      try {
        const resultado = await obtenerSellos();
        if (vigente) setSellos(resultado);
      } catch (error) {
        console.error('No se pudieron cargar los sellos del perfil activo:', error);
        if (vigente) setSellos([]);
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarSellos();
    window.addEventListener(PERFIL_CAMBIO_EVENTO, cargarSellos);

    return () => {
      vigente = false;
      window.removeEventListener(PERFIL_CAMBIO_EVENTO, cargarSellos);
    };
  }, []);

  const selloMap  = Object.fromEntries(sellos.map((s) => [s.id_estacion, s]));
  const total     = stations.length;
  const obtenidos = stations.filter((s) => Boolean(selloMap[s.id_estacion])).length;
  const pct       = total > 0 ? Math.round((obtenidos / total) * 100) : 0;

  return (
    <div style={{ paddingBottom: 'calc(var(--nav-h) + var(--sab) + 24px)' }}>

      {/* ── Portada del pasaporte ── */}
      <div className="passport-cover">
        <p className="passport-cover-eyebrow">Pasaporte Digital</p>
        <h1>Mi Pasaporte</h1>
        <p className="passport-cover-sub">Centro de Visitantes Angostura</p>
      </div>

      <div style={{ padding: '20px 16px 0' }}>

        {/* ── Resumen de progreso ── */}
        <div className="progress-card" style={{ marginTop: 0 }}>
          <div className="progress-header">
            <div>
              <p className="progress-label">Sellos obtenidos</p>
              <p className="progress-count">
                {obtenidos}<span>/{total}</span>
              </p>
            </div>
            <div>
              <p className="progress-pct">{pct}%</p>
              <p className="progress-pct-label">completado</p>
            </div>
          </div>
          <div
            className="progress-bar-track"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {/* Cuenta opcional y respaldo del pasaporte */}
        <AccountPanel />

        {/* Banner completado */}
        {!cargando && obtenidos === total && total > 0 && (
          <div className="complete-banner">
            <div className="complete-banner-icon">🎉</div>
            <h3>¡Recorrido completo!</h3>
            <p>Presentá tu pasaporte al personal del Centro de Visitantes.</p>
          </div>
        )}

        {/* ── Grilla de sellos ── */}
        <p className="section-title">Colección de sellos</p>

        {cargando ? (
          <p style={{ textAlign: 'center', color: 'var(--ink-soft)', padding: '32px 0' }}>
            Cargando sellos…
          </p>
        ) : (
          <div className="stamps-grid">
            {stations.map((s) => {
              const sello   = selloMap[s.id_estacion];
              const hecho   = !!sello;
              return (
                <div
                  key={s.id}
                  className={`stamp-card ${hecho ? 'visitado' : 'bloqueado'}`}
                  aria-label={hecho ? `Sello de ${s.nombre} obtenido` : `Sello de ${s.nombre} pendiente`}
                >
                  {/* Círculo del sello */}
                  <div className="stamp-inner-ring">
                    {hecho ? s.emoji : '🔒'}
                  </div>

                  <p className="stamp-nombre">{s.nombre}</p>

                  <span className={`stamp-badge ${hecho ? 'done' : 'pending'}`}>
                    {hecho ? '✓ Obtenido' : 'Pendiente'}
                  </span>

                  {hecho && sello.fecha && (
                    <p className="stamp-fecha">
                      {new Date(sello.fecha).toLocaleDateString('es-CL', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Estado vacío */}
        {!cargando && obtenidos === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">🗺️</div>
            <h2>Sin sellos todavía</h2>
            <p>
              Escanea el código QR de la primera señal del recorrido para obtener tu primer sello.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
