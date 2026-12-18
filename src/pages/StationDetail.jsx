/** Ficha informativa de estación + confirmación de visita. */

import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { obtenerEstacionPorId } from '../services/stationService';
import { ESTACIONES_ACTUALIZADAS_EVENTO } from '../services/appEvents';
import { registrarVisita, yaVisitada } from '../services/visitService';
import { PERFIL_CAMBIO_EVENTO } from '../services/profileService';
import StationQuiz from '../components/StationQuiz';
import { contarEspeciesDeEstacion, obtenerEstadoAlbum } from '../services/albumService';

export default function StationDetail() {
  const { id }       = useParams();
  const location     = useLocation();
  const [station, setStation] = useState(null);
  const [cargandoEstacion, setCargandoEstacion] = useState(true);
  const validated    = Boolean(location.state?.stationValidated);
  const method       = location.state?.identificationMethod;

  const [visitada,  setVisitada]  = useState(false);
  const [cargando,  setCargando]  = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje,   setMensaje]   = useState(null);

  useEffect(() => {
    let vivo = true;

    async function cargarEstacion() {
      setCargandoEstacion(true);
      try {
        const encontrada = await obtenerEstacionPorId(id);
        if (vivo) setStation(encontrada);
      } finally {
        if (vivo) setCargandoEstacion(false);
      }
    }

    cargarEstacion();
    window.addEventListener(ESTACIONES_ACTUALIZADAS_EVENTO, cargarEstacion);

    return () => {
      vivo = false;
      window.removeEventListener(ESTACIONES_ACTUALIZADAS_EVENTO, cargarEstacion);
    };
  }, [id]);

  useEffect(() => {
    let vivo = true;
    if (!station) return undefined;

    async function consultarVisitaDelPerfil() {
      setCargando(true);
      try {
        const resultado = await yaVisitada(station.id_estacion);
        if (vivo) setVisitada(resultado);
      } catch {
        if (vivo) {
          setMensaje({ tipo: 'error', texto: 'No se pudo consultar el pasaporte local.' });
        }
      } finally {
        if (vivo) setCargando(false);
      }
    }

    consultarVisitaDelPerfil();
    window.addEventListener(PERFIL_CAMBIO_EVENTO, consultarVisitaDelPerfil);

    return () => {
      vivo = false;
      window.removeEventListener(PERFIL_CAMBIO_EVENTO, consultarVisitaDelPerfil);
    };
  }, [station]);

  useEffect(() => {
    if (!mensaje) return;
    const t = setTimeout(() => setMensaje(null), 5000);
    return () => clearTimeout(t);
  }, [mensaje]);

  async function handleRegistrar() {
    if (!station || !validated || visitada || guardando) return;
    setGuardando(true);
    setMensaje(null);
    try {
      const r = await registrarVisita(station);
      setVisitada(true);

      let extraAlbum = '';
      if (!r.yaExiste) {
        try {
          const cantidad = contarEspeciesDeEstacion(await obtenerEstadoAlbum(), station.id_estacion);
          if (cantidad > 0) extraAlbum = ` Responde el mini quiz para desbloquear ${cantidad} especies en tu Álbum.`;
        } catch {
          /* el aviso del álbum es opcional: si falla, se muestra solo el sello */
        }
      }

      setMensaje({
        tipo: r.yaExiste ? 'info' : 'success',
        texto: r.yaExiste
          ? 'Esta estación ya estaba registrada en tu pasaporte.'
          : `¡Sello de «${station.nombre}» obtenido! Revisa tu Pasaporte.${extraAlbum}`,
      });
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo guardar la visita. Inténtalo de nuevo.' });
    } finally {
      setGuardando(false);
    }
  }

  if (cargandoEstacion) {
    return (
      <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--ink-soft)' }}>
        <p style={{ marginTop: 60 }}>Cargando estación…</p>
      </div>
    );
  }

  /* ── Estación no encontrada ── */
  if (!station) {
    return (
      <div style={{ padding: '24px 16px' }}>
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <h2>Estación no encontrada</h2>
          <p style={{ marginBottom: 20 }}>El código leído no corresponde a ninguna estación.</p>
          <Link to="/escanear" className="btn btn-primary">Volver al escáner</Link>
        </div>
      </div>
    );
  }

  if (cargando) {
    return (
      <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--ink-soft)' }}>
        <p style={{ marginTop: 60 }}>Cargando estación…</p>
      </div>
    );
  }

  /* Color de la banda de categoría */
  const accentColor = station.colorText ?? 'var(--forest-600)';
  const bgColor     = station.colorBg   ?? 'var(--forest-50)';

  return (
    <div style={{ padding: 'calc(var(--sat) + 8px) 16px calc(var(--nav-h) + var(--sab) + 24px)' }}>

      {/* ── Volver ── */}
      <Link to="/" className="back-btn">← Volver al recorrido</Link>

      {/* ── Tarjeta principal de la estación ── */}
      <div className="detail-header">
        <div className="detail-header-band" style={{ background: accentColor }} />
        <div className="detail-header-body">
          <div className="detail-top-row">
            <div className="detail-icon-wrap" style={{ background: bgColor }} aria-hidden="true">
              {station.emoji}
            </div>
            <div className="detail-meta">
              <p className="detail-categoria">{station.categoria}</p>
              <p className="detail-nombre">{station.nombre}</p>
              <p className="detail-codigo">{station.codigo}</p>
            </div>
          </div>

          {station.subcategoria && (
            <p className="detail-subcategoria">{station.subcategoria}</p>
          )}

          <p className="detail-descripcion">{station.descripcion}</p>
        </div>
      </div>

      {/* ── Ficha educativa ── */}
      {station.ficha && (
        <div className="edu-card" aria-label={`Ficha educativa: ${station.ficha.nombreComun}`}>
          <div className="edu-card-header">
            <p className="edu-card-eyebrow">Especie destacada</p>
            <p className="edu-card-title">{station.ficha.nombreComun}</p>
            <p className="edu-card-scientific">{station.ficha.nombreCientifico}</p>
          </div>
          <div className="edu-card-body">
            {[
              { label: 'Características',          val: station.ficha.caracteristicas },
              { label: 'Hábitat',                  val: station.ficha.habitat },
              { label: 'Alimentación',             val: station.ficha.alimentacion },
              { label: 'Referencia en el entorno', val: station.ficha.presenciaLocal },
              { label: 'Estado de conservación',   val: station.ficha.estadoConservacion },
              { label: 'Dato adicional',           val: station.ficha.datoAdicional },
            ]
              .filter((f) => f.val)
              .map((f) => (
                <div className="edu-fact" key={f.label}>
                  <p className="edu-fact-label">{f.label}</p>
                  <p className="edu-fact-text">{f.val}</p>
                </div>
              ))}
            <p className="edu-source">Fuente: {station.ficha.fuenteContenido}</p>
          </div>
        </div>
      )}

      {/* ── Galería ── */}
      {station.galeria?.length > 0 && (
        <div className="gallery-card" aria-label="Galería de fauna">
          <div className="gallery-card-header">
            <p className="gallery-card-label">Fotografías de referencia</p>
            <p className="gallery-card-title">Galería de fauna</p>
          </div>
          <div className="gallery-grid">
            {station.galeria.map((img) => (
              <div className="gallery-item" key={img.titulo}>
                <img src={img.src} alt={img.alt} loading="lazy" />
                <p className="gallery-caption">{img.titulo}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Aviso dev ── */}
      {import.meta.env.DEV && station.estadoCatalogo === 'propuesta' && (
        <div className="alert alert-info" role="note">
          Contenido propuesto — confirmar codificación QR con el Centro antes de instalar señalética.
        </div>
      )}

      {/* ── Alertas de estado ── */}
      {mensaje && (
        <div className={`alert alert-${mensaje.tipo}`} role="alert" aria-live="assertive">
          {mensaje.texto}
        </div>
      )}

      {/* ── Área de registro ── */}
      {visitada ? (
        <div className="alert alert-success" role="status">
          🏅 Ya obtuviste el sello de esta estación. ¡Bien hecho!
        </div>
      ) : validated ? (
        <div className="register-card">
          <div className="register-card-header">
            <p className="register-card-title">📍 Registro de visita</p>
          </div>
          <div className="register-card-body">
            <p className="scan-validated-note">
              ✅ {method === 'manual'
                ? 'Código ingresado y validado correctamente.'
                : 'Código QR reconocido correctamente.'}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={handleRegistrar}
              disabled={guardando}
            >
              {guardando ? 'Guardando…' : '🏅 Registrar visita y obtener sello'}
            </button>
          </div>
        </div>
      ) : (
        <div className="register-card">
          <div className="register-card-header">
            <p className="register-card-title">¿Estás en esta estación?</p>
          </div>
          <div className="register-card-body">
            <p style={{ color: 'var(--ink-soft)', fontSize: '0.88rem', marginBottom: 14 }}>
              Para registrar la visita y obtener el sello, primero escanea el código QR de la señal física.
            </p>
            <Link to="/escanear" className="btn btn-primary btn-full">
              📷 Abrir escáner QR
            </Link>
          </div>
        </div>
      )}

      {/* ── Mini quiz (desbloquea especies del Álbum) ── */}
      <StationQuiz key={station.id_estacion} idEstacion={station.id_estacion} visitada={visitada} />

      {/* ── Ver pasaporte ── */}
      <div style={{ marginTop: 14 }}>
        <Link to="/pasaporte" className="btn btn-ghost btn-full">
          📖 Ver mi Pasaporte Digital
        </Link>
      </div>
    </div>
  );
}
