import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import useStations from '../hooks/useStations';
import { obtenerVisitas } from '../services/visitService';
import { PERFIL_CAMBIO_EVENTO } from '../services/profileService';

export default function Home() {
  const { stations } = useStations();
  const [visitadas, setVisitadas] = useState(new Set());

  useEffect(() => {
    let vigente = true;

    async function cargarVisitas() {
      try {
        const visitas = await obtenerVisitas();
        if (vigente) setVisitadas(new Set(visitas.map((visita) => visita.id_estacion)));
      } catch (error) {
        console.error('No se pudieron cargar las visitas del perfil activo:', error);
        if (vigente) setVisitadas(new Set());
      }
    }

    cargarVisitas();
    window.addEventListener(PERFIL_CAMBIO_EVENTO, cargarVisitas);

    return () => {
      vigente = false;
      window.removeEventListener(PERFIL_CAMBIO_EVENTO, cargarVisitas);
    };
  }, []);

  const total     = stations.length;
  const visitados = stations.filter((s) => visitadas.has(s.id_estacion)).length;
  const pct       = total > 0 ? Math.round((visitados / total) * 100) : 0;

  return (
    <div style={{ paddingBottom: 'calc(var(--nav-h) + var(--sab) + 16px)' }}>

      {/* ── Banner superior ── */}
      <div className="screen-hero">
        <p className="screen-hero-label">Centro de Visitantes</p>
        <h1>AngosturaPASS</h1>
        <p>Explora las estaciones y colecciona tu pasaporte digital.</p>
      </div>

      <div style={{ padding: '0 16px' }}>

        {/* ── Progreso ── */}
        <div className="progress-card">
          <div className="progress-header">
            <div>
              <p className="progress-label">Estaciones visitadas</p>
              <p className="progress-count">
                {visitados}<span>/{total}</span>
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

        {/* ── Botón escanear ── */}
        <Link to="/escanear" className="btn btn-primary btn-full scan-entry-button">
          📷 Escanear QR de una estación
        </Link>

        {/* ── Estaciones ── */}
        <p className="section-title">Estaciones del recorrido</p>

        {stations.map((s) => {
          const hecho = visitadas.has(s.id_estacion);
          return (
            <Link
              key={s.id}
              to={`/estacion/${s.id}`}
              className="station-card"
              aria-label={`${s.nombre}${hecho ? ', visitada' : ''}`}
            >
              {/* Banda lateral de color */}
              <div
                className="station-card-accent"
                style={{ background: s.colorText }}
              />

              <div className="station-card-body">
                {/* Ícono */}
                <div
                  className="station-card-icon"
                  style={{ background: s.colorBg }}
                  aria-hidden="true"
                >
                  {s.emoji}
                </div>

                {/* Info */}
                <div className="station-card-info">
                  <p className="station-card-num">{s.codigo}</p>
                  <p className="station-card-nombre">{s.nombre}</p>
                  <p className="station-card-sub">{s.subcategoria || s.categoria}</p>
                </div>

                {/* Estado */}
                <div className="station-card-status">
                  <div className={`status-dot${hecho ? ' done' : ''}`} />
                  <span style={{ fontSize: '0.65rem', color: hecho ? 'var(--forest-600)' : 'var(--ink-soft)', fontWeight: 700, marginTop: 2 }}>
                    {hecho ? 'Listo' : 'Pendiente'}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        {/* Banner completado */}
        {visitados === total && total > 0 && (
          <div className="complete-banner">
            <div className="complete-banner-icon">🏅</div>
            <h3>¡Recorrido completo!</h3>
            <p>Presentá tu pasaporte al personal del Centro de Visitantes.</p>
          </div>
        )}
      </div>
    </div>
  );
}
