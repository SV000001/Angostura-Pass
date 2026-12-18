import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import species, { CATEGORIAS } from '../data/species';
import useStations from '../hooks/useStations';
import useAlbumEstado from '../hooks/useAlbumEstado';
import { alternarModoDemo, marcarEspeciesVistas } from '../services/albumService';

/**
 * Fotos del álbum: cualquier imagen en src/assets/album/ cuyo nombre
 * coincida con el `slug` de la especie (ej.: pato-real.webp).
 */
const fotosModulos = import.meta.glob('../assets/album/*.{webp,jpg,jpeg,png}', {
  eager: true,
  import: 'default',
});

const FOTOS = Object.fromEntries(
  Object.entries(fotosModulos).map(([ruta, url]) => [
    ruta.split('/').pop().replace(/\.[^.]+$/, ''),
    url,
  ]),
);

const catInfo = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c]));
const porSlug = Object.fromEntries(species.map((e) => [e.slug, e]));

const nombreEstacion = (lista, id) => lista.find((s) => s.id_estacion === id)?.nombre ?? 'una estación';
const nombreCorto = (lista, id) => nombreEstacion(lista, id).replace(/^Estación /, '');

/** Quita tildes y pasa a minúsculas para buscar sin importar acentos. */
const normalizar = (t) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const VACIO = new Set();

export default function Album() {
  const { stations } = useStations();
  const { estado } = useAlbumEstado();
  const [filtro, setFiltro]       = useState('Todas');
  const [busqueda, setBusqueda]   = useState('');
  const [seleccion, setSeleccion] = useState(null);
  const [ocultoClave, setOcultoClave] = useState('');
  const taps = useRef({ n: 0, t: 0 });

  const desbloqueadas = estado?.desbloqueadas ?? VACIO;
  const totalDesbloqueadas = desbloqueadas.size;
  const pct = Math.round((totalDesbloqueadas / species.length) * 100);

  /* ── Aviso de especies nuevas ── */
  const nuevas = estado?.nuevas ?? [];
  const claveNuevas = nuevas.join(',');
  const mostrarAviso = claveNuevas !== '' && claveNuevas !== ocultoClave;

  const cerrarAviso = useCallback(() => {
    if (!estado) return;
    setOcultoClave(estado.nuevas.join(','));
    marcarEspeciesVistas(estado.idPerfil, estado.nuevas);
  }, [estado]);

  /* ── Modo demo: 5 toques seguidos sobre el título ── */
  function tocarTitulo() {
    const ahora = Date.now();
    taps.current = ahora - taps.current.t < 1500
      ? { n: taps.current.n + 1, t: ahora }
      : { n: 1, t: ahora };
    if (taps.current.n >= 5) {
      taps.current = { n: 0, t: 0 };
      alternarModoDemo();
    }
  }

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return species.filter((e) => {
      const abierta = desbloqueadas.has(e.slug);
      if (filtro === 'Desbloqueadas' && !abierta) return false;
      if (filtro !== 'Todas' && filtro !== 'Desbloqueadas' && e.categoria !== filtro) return false;
      if (!q) return true;
      /* Las especies bloqueadas no se pueden buscar por nombre (siguen siendo un misterio). */
      return abierta && normalizar(`${e.nombre} ${e.cientifico}`).includes(q);
    });
  }, [filtro, busqueda, desbloqueadas]);

  const conteo = useMemo(() => {
    const c = {
      Todas: { abiertas: desbloqueadas.size, total: species.length },
      Desbloqueadas: { abiertas: desbloqueadas.size, total: desbloqueadas.size },
    };
    species.forEach((e) => {
      c[e.categoria] ??= { abiertas: 0, total: 0 };
      c[e.categoria].total += 1;
      if (desbloqueadas.has(e.slug)) c[e.categoria].abiertas += 1;
    });
    return c;
  }, [desbloqueadas]);

  /* Cerrar con Escape y bloquear el scroll de fondo mientras hay una hoja abierta */
  const hojaAbierta = Boolean(seleccion) || mostrarAviso;
  useEffect(() => {
    if (!hojaAbierta) return undefined;
    const onKey = (ev) => {
      if (ev.key !== 'Escape') return;
      if (seleccion) setSeleccion(null);
      else cerrarAviso();
    };
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflowPrevio;
    };
  }, [hojaAbierta, seleccion, cerrarAviso]);

  const seleccionAbierta = seleccion ? desbloqueadas.has(seleccion.slug) : false;
  const estacionSeleccion = seleccion ? estado?.estacionDeEspecie.get(seleccion.slug) : null;

  return (
    <div style={{ paddingBottom: 'calc(var(--nav-h) + var(--sab) + 24px)' }}>

      {/* ── Portada del álbum ── */}
      <div className="passport-cover">
        <p className="passport-cover-eyebrow">Álbum de especies</p>
        <h1 onClick={tocarTitulo}>Álbum Angostura</h1>
        <p className="passport-cover-sub">
          Visita estaciones y aprueba sus mini quizzes para desbloquear las especies del Embalse Angostura, Biobío
        </p>
      </div>

      <div style={{ padding: '4px 16px 0' }}>

        {estado?.demo && (
          <div className="alert alert-info" role="status" style={{ marginTop: 16 }}>
            Modo demo activo: todas las especies están desbloqueadas. Toca 5 veces el título para salir.
          </div>
        )}

        {/* ── Quizzes pendientes ── */}
        {estado && !estado.demo && estado.pendientesQuiz.size > 0 && (
          <div className="alert alert-info" role="status" style={{ marginTop: 16 }}>
            <strong>
              Tienes {estado.pendientesQuiz.size} {estado.pendientesQuiz.size === 1 ? 'mini quiz pendiente' : 'mini quizzes pendientes'}.
            </strong>{' '}
            Respóndelos para desbloquear sus especies:
            <div className="album-pendientes">
              {[...estado.pendientesQuiz].sort((a, b) => a - b).map((id) => (
                <Link key={id} to={`/estacion/${id}`} className="album-pendiente-link">
                  🧩 {nombreCorto(stations, id)}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* ── Progreso ── */}
        <div className="progress-card">
          <div className="progress-header">
            <div>
              <p className="progress-label">Especies desbloqueadas</p>
              <p className="progress-count">{totalDesbloqueadas}<span>/{species.length}</span></p>
            </div>
            <div>
              <p className="progress-pct">{pct}%</p>
              <p className="progress-pct-label">completado</p>
            </div>
          </div>
          <div className="progress-bar-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {/* ── Buscador ── */}
        <input
          type="search"
          className="album-search"
          style={{ marginTop: 16 }}
          placeholder="Buscar entre tus especies…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar especie"
        />

        {/* ── Filtros ── */}
        <div className="album-filters" role="tablist" aria-label="Categorías">
          {['Todas', 'Desbloqueadas', ...CATEGORIAS.map((c) => c.id)].map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={filtro === id}
              className={`album-chip${filtro === id ? ' active' : ''}`}
              onClick={() => setFiltro(id)}
            >
              {catInfo[id] && <span aria-hidden="true">{catInfo[id].emoji} </span>}
              {id}{' '}
              <span className="album-chip-count">
                {id === 'Desbloqueadas'
                  ? conteo[id].abiertas
                  : `${conteo[id]?.abiertas ?? 0}/${conteo[id]?.total ?? 0}`}
              </span>
            </button>
          ))}
        </div>

        <p className="section-title">
          {visibles.length} {visibles.length === 1 ? 'especie' : 'especies'}
        </p>

        {/* ── Grilla ── */}
        {visibles.length > 0 ? (
          <div className="album-grid">
            {visibles.map((e) => {
              const cat      = catInfo[e.categoria];
              const abierta  = desbloqueadas.has(e.slug);
              const foto     = FOTOS[e.slug];
              const idEst    = estado?.estacionDeEspecie.get(e.slug);

              if (!abierta) {
                return (
                  <button
                    type="button"
                    key={e.slug}
                    className="album-card locked"
                    onClick={() => setSeleccion(e)}
                    aria-label={`Especie bloqueada de la categoría ${e.categoria}`}
                  >
                    <div className="album-card-media album-card-media-locked">
                      <span className="album-card-lock" aria-hidden="true">🔒</span>
                      <span className="album-card-cat" style={{ background: cat.color }}>
                        {e.categoria}
                      </span>
                    </div>
                    <p className="album-card-nombre">Especie misteriosa</p>
                    <p className="album-card-pista">
                      {idEst && estado?.pendientesQuiz.has(idEst)
                        ? `🧩 Quiz: ${nombreCorto(stations, idEst)}`
                        : idEst ? `Estación ${nombreCorto(stations, idEst)}` : 'Completa una estación'}
                    </p>
                  </button>
                );
              }

              return (
                <button
                  type="button"
                  key={e.slug}
                  className="album-card"
                  onClick={() => setSeleccion(e)}
                  aria-label={`Ver ficha de ${e.nombre}`}
                >
                  <div className="album-card-media" style={{ background: cat.bg }}>
                    {foto ? (
                      <img src={foto} alt={e.nombre} loading="lazy" />
                    ) : (
                      <span className="album-card-emoji" aria-hidden="true">{cat.emoji}</span>
                    )}
                    <span className="album-card-cat" style={{ background: cat.color }}>
                      {e.categoria}
                    </span>
                  </div>
                  <p className="album-card-nombre">{e.nombre}</p>
                  <p className="album-card-cientifico">{e.cientifico}</p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">{filtro === 'Desbloqueadas' && !busqueda ? '🔒' : '🔍'}</div>
            <h2>{filtro === 'Desbloqueadas' && !busqueda ? 'Aún no desbloqueas especies' : 'Sin resultados'}</h2>
            <p>
              {filtro === 'Desbloqueadas' && !busqueda
                ? 'Escanea el QR de una estación, registra tu visita y aprueba su mini quiz para desbloquear sus especies.'
                : 'No encontramos especies desbloqueadas con esa búsqueda.'}
            </p>
          </div>
        )}
      </div>

      {/* ── Aviso: especies nuevas ── */}
      {mostrarAviso && !seleccion && (
        <div
          className="modal-overlay"
          onClick={(ev) => { if (ev.target === ev.currentTarget) cerrarAviso(); }}
        >
          <div className="modal-sheet album-sheet" role="dialog" aria-modal="true" aria-label="Nuevas especies">
            <div className="modal-drag-handle" />
            <div className="album-unlock-hero" aria-hidden="true">🎉</div>
            <h2 className="album-unlock-title">¡Nuevas especies en tu álbum!</h2>
            <p className="album-unlock-sub">
              Desbloqueaste {nuevas.length} {nuevas.length === 1 ? 'especie' : 'especies'}.
            </p>
            <div className="album-unlock-list">
              {nuevas.map((slug) => {
                const e = porSlug[slug];
                if (!e) return null;
                return (
                  <div className="album-unlock-item" key={slug}>
                    <span aria-hidden="true">{catInfo[e.categoria].emoji}</span> {e.nombre}
                  </div>
                );
              })}
            </div>
            <button type="button" className="btn btn-primary btn-full" onClick={cerrarAviso}>
              Ver mi álbum
            </button>
          </div>
        </div>
      )}

      {/* ── Ficha de la especie ── */}
      {seleccion && (
        <div
          className="modal-overlay"
          onClick={(ev) => { if (ev.target === ev.currentTarget) setSeleccion(null); }}
        >
          <div
            className="modal-sheet album-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={seleccionAbierta ? `Ficha de ${seleccion.nombre}` : 'Especie bloqueada'}
          >
            <div className="modal-drag-handle" />

            <div
              className="album-sheet-media"
              style={{ background: seleccionAbierta ? catInfo[seleccion.categoria].bg : undefined }}
            >
              {!seleccionAbierta ? (
                <span className="album-card-lock" aria-hidden="true">🔒</span>
              ) : FOTOS[seleccion.slug] ? (
                <img src={FOTOS[seleccion.slug]} alt={seleccion.nombre} />
              ) : (
                <span className="album-card-emoji" aria-hidden="true">
                  {catInfo[seleccion.categoria].emoji}
                </span>
              )}
            </div>

            <div className="edu-card album-sheet-card">
              <div className="edu-card-header">
                <p className="edu-card-eyebrow">{seleccion.categoria}</p>
                <p className="edu-card-title">{seleccionAbierta ? seleccion.nombre : 'Especie misteriosa'}</p>
                {seleccionAbierta && <p className="edu-card-scientific">{seleccion.cientifico}</p>}
              </div>
              <div className="edu-card-body">
                {(seleccionAbierta
                  ? [
                      { label: 'Descripción',            val: seleccion.descripcion },
                      { label: 'Hábitat',                val: seleccion.habitat },
                      { label: 'Alimentación',           val: seleccion.alimentacion },
                      { label: 'Dato interesante',       val: seleccion.dato },
                      { label: 'Estado de conservación', val: seleccion.estado },
                      {
                        label: 'Presencia en la zona',
                        val: seleccion.registro === 'angostura'
                          ? 'Registrada en el Embalse Angostura y su entorno.'
                          : 'Propia de la precordillera del Biobío; su presencia en Angostura está por confirmar.',
                      },
                      {
                        label: 'Desbloqueada en',
                        val: estacionSeleccion ? nombreEstacion(stations, estacionSeleccion) : null,
                      },
                    ]
                  : [
                      {
                        label: 'Cómo desbloquearla',
                        val: !estacionSeleccion
                          ? 'Escanea el código QR de una estación, registra tu visita y aprueba su mini quiz.'
                          : estado?.pendientesQuiz.has(estacionSeleccion)
                            ? `Ya visitaste la «${nombreEstacion(stations, estacionSeleccion)}». Responde su mini quiz de 3 preguntas para desbloquear esta especie.`
                            : `Completa la «${nombreEstacion(stations, estacionSeleccion)}»: escanea su código QR, registra tu visita y aprueba su mini quiz.`,
                      },
                      { label: 'Pista de hábitat', val: seleccion.habitat },
                    ]
                )
                  .filter((f) => f.val)
                  .map((f) => (
                    <div className="edu-fact" key={f.label}>
                      <p className="edu-fact-label">{f.label}</p>
                      <p className="edu-fact-text">{f.val}</p>
                    </div>
                  ))}
                {seleccionAbierta && seleccion.fuente && (
                  <p className="edu-source">Fuente: {seleccion.fuente}</p>
                )}
              </div>
            </div>

            {!seleccionAbierta && estacionSeleccion && estado?.pendientesQuiz.has(estacionSeleccion) && (
              <Link
                to={`/estacion/${estacionSeleccion}`}
                className="btn btn-secondary btn-full"
                style={{ marginBottom: 10 }}
              >
                🧩 Ir al quiz de la estación
              </Link>
            )}
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => setSeleccion(null)}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
