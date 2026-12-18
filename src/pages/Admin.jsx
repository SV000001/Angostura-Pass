/**
 * Admin.jsx — Vista de administración de estaciones (/admin).
 *
 * Permite agregar, editar, eliminar y restablecer estaciones del recorrido
 * almacenadas localmente en IndexedDB.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useStations from '../hooks/useStations';
import {
  CATEGORIAS_ESTACION,
  eliminarEstacion,
  guardarEstacion,
  restablecerEstacionesPorDefecto,
  sincronizarCatalogoCompletoAFirestore,
  sugerirSiguienteCodigo,
} from '../services/stationService';
import { firebaseConfigurado } from '../firebase/firebase';

const FORM_VACIO = {
  id_estacion: null,
  codigo: '',
  nombre: '',
  categoria: 'Flora',
  subcategoria: '',
  emoji: '🌿',
  descripcion: '',
  nombreComun: '',
  nombreCientifico: '',
  caracteristicas: '',
  habitat: '',
  alimentacion: '',
};

export default function Admin() {
  const { stations, cargando } = useStations();

  const [mostrarForm, setMostrarForm] = useState(false);
  const [mostrarFicha, setMostrarFicha] = useState(false);
  const [form, setForm] = useState(FORM_VACIO);
  const [guardando, setGuardando] = useState(false);
  const [confirmarBorrarId, setConfirmarBorrarId] = useState(null);
  const [confirmarReset, setConfirmarReset] = useState(false);
  const [alerta, setAlerta] = useState(null); // { tipo, texto }
  const [estadoNube, setEstadoNube] = useState(firebaseConfigurado ? 'conectando' : 'local');

  useEffect(() => {
    if (!firebaseConfigurado) return;
    sincronizarCatalogoCompletoAFirestore(false)
      .then((res) => {
        setEstadoNube(res.ok ? 'sincronizado' : 'local');
      })
      .catch((err) => {
        setEstadoNube(err?.code === 'permission-denied' ? 'sin-permisos' : 'pendiente');
      });
  }, []);

  function mostrarMensaje(tipo, texto) {
    setAlerta({ tipo, texto });
    setTimeout(() => {
      setAlerta((actual) => (actual?.texto === texto ? null : actual));
    }, 4500);
  }

  function abrirNuevo() {
    setForm({
      ...FORM_VACIO,
      codigo: sugerirSiguienteCodigo(stations),
    });
    setMostrarFicha(false);
    setMostrarForm(true);
    setConfirmarBorrarId(null);
  }

  function abrirEdicion(estacion) {
    const tieneFicha = Boolean(estacion.ficha);
    setForm({
      id_estacion: estacion.id_estacion,
      codigo: estacion.codigo || '',
      nombre: estacion.nombre || '',
      categoria: CATEGORIAS_ESTACION[estacion.categoria] ? estacion.categoria : 'Flora',
      subcategoria: estacion.subcategoria || '',
      emoji: estacion.emoji || CATEGORIAS_ESTACION[estacion.categoria]?.emoji || '🌿',
      descripcion: estacion.descripcion || '',
      nombreComun: estacion.ficha?.nombreComun || '',
      nombreCientifico: estacion.ficha?.nombreCientifico || '',
      caracteristicas: estacion.ficha?.caracteristicas || '',
      habitat: estacion.ficha?.habitat || '',
      alimentacion: estacion.ficha?.alimentacion || '',
    });
    setMostrarFicha(tieneFicha);
    setMostrarForm(true);
    setConfirmarBorrarId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cerrarFormulario() {
    setMostrarForm(false);
    setForm(FORM_VACIO);
  }

  function handleCategoriaChange(nuevaCat) {
    const emojiAnterior = CATEGORIAS_ESTACION[form.categoria]?.emoji;
    const emojiNuevo = CATEGORIAS_ESTACION[nuevaCat]?.emoji || '🌿';
    setForm((prev) => ({
      ...prev,
      categoria: nuevaCat,
      emoji: !prev.emoji || prev.emoji === emojiAnterior ? emojiNuevo : prev.emoji,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    setAlerta(null);

    try {
      const tieneDatosFicha =
        form.nombreComun.trim() ||
        form.nombreCientifico.trim() ||
        form.caracteristicas.trim() ||
        form.habitat.trim() ||
        form.alimentacion.trim();

      const payload = {
        id_estacion: form.id_estacion,
        codigo: form.codigo,
        nombre: form.nombre,
        categoria: form.categoria,
        subcategoria: form.subcategoria,
        emoji: form.emoji,
        descripcion: form.descripcion,
        ficha: tieneDatosFicha
          ? {
              nombreComun: form.nombreComun,
              nombreCientifico: form.nombreCientifico,
              caracteristicas: form.caracteristicas,
              habitat: form.habitat,
              alimentacion: form.alimentacion,
            }
          : null,
      };

      const { estacion: guardada, nube } = await guardarEstacion(payload);
      setEstadoNube(nube);
      const sufijoNube =
        nube === 'sincronizado'
          ? ' y sincronizada en la nube.'
          : nube === 'sin-permisos'
            ? ' (solo local: faltan permisos en Firestore).'
            : ' (guardada localmente).';
      mostrarMensaje(
        nube === 'sin-permisos' ? 'info' : 'success',
        form.id_estacion != null
          ? `Estación "${guardada.nombre}" actualizada${sufijoNube}`
          : `Estación "${guardada.nombre}" agregada (${guardada.codigo})${sufijoNube}`,
      );
      cerrarFormulario();
    } catch (err) {
      mostrarMensaje('error', err?.message || 'No se pudo guardar la estación.');
    } finally {
      setGuardando(false);
    }
  }

  async function handleEliminar(estacion) {
    try {
      const nube = await eliminarEstacion(estacion.id_estacion);
      setEstadoNube(nube);
      setConfirmarBorrarId(null);
      if (form.id_estacion === estacion.id_estacion) {
        cerrarFormulario();
      }
      mostrarMensaje(
        'info',
        nube === 'sincronizado'
          ? `Estación "${estacion.nombre}" eliminada en todos los dispositivos.`
          : `Estación "${estacion.nombre}" eliminada localmente.`,
      );
    } catch {
      mostrarMensaje('error', 'No se pudo eliminar la estación.');
    }
  }

  async function handleRestablecer() {
    try {
      const nube = await restablecerEstacionesPorDefecto();
      setEstadoNube(nube);
      setConfirmarReset(false);
      cerrarFormulario();
      mostrarMensaje(
        nube === 'sin-permisos' ? 'info' : 'success',
        nube === 'sincronizado'
          ? 'Catálogo inicial restablecido y sincronizado (ANG001–ANG007).'
          : 'Catálogo inicial restablecido localmente (ANG001–ANG007).',
      );
    } catch {
      mostrarMensaje('error', 'No se pudo restablecer el catálogo.');
    }
  }

  const editando = form.id_estacion != null;

  return (
    <div className="admin-page">
      {/* Encabezado */}
      <div className="screen-hero admin-hero">
        <div className="admin-hero-top">
          <Link to="/" className="admin-back-pill">
            ← Volver a la app
          </Link>
          <span className="admin-badge">Modo Admin</span>
        </div>
        <p className="screen-hero-label">Gestión de contenido</p>
        <h1>Administrar Estaciones</h1>
        <p>Agrega, edita o elimina estaciones del recorrido AngosturaPASS.</p>
      </div>

      <div className="admin-container">
        <div className={`alert ${estadoNube === 'sincronizado' ? 'alert-success' : 'alert-info'}`} style={{ marginTop: 0 }}>
          {estadoNube === 'sincronizado' && '☁️ Sincronización automática activa: los cambios se reflejan en todos los celulares.'}
          {estadoNube === 'conectando' && '☁️ Conectando con Firebase para sincronizar catálogo…'}
          {estadoNube === 'sin-permisos' && '⚠️ Faltan permisos para escribir en Firestore. Actualiza firestore.rules en Firebase Console.'}
          {estadoNube === 'pendiente' && '📡 Sin conexión a la nube: los cambios se están guardando solo en este equipo.'}
          {estadoNube === 'local' && '📱 Modo local: Firebase no está configurado en .env.local.'}
        </div>

        {alerta && (
          <div className={`alert alert-${alerta.tipo}`} role="alert" aria-live="polite">
            {alerta.texto}
          </div>
        )}

        {/* Barra de acciones */}
        {!mostrarForm && (
          <div className="admin-actions-bar">
            <button type="button" className="btn btn-primary btn-full" onClick={abrirNuevo}>
              ＋ Agregar nueva estación
            </button>
          </div>
        )}

        {/* Formulario Agregar / Editar */}
        {mostrarForm && (
          <section className="admin-form-card" aria-label={editando ? 'Editar estación' : 'Nueva estación'}>
            <div className="admin-form-header">
              <h2>{editando ? `Editar ${form.codigo}` : 'Nueva estación'}</h2>
              <button type="button" className="admin-close-btn" onClick={cerrarFormulario} aria-label="Cerrar formulario">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="admin-form">
              <div className="admin-form-row-2">
                <div className="admin-field">
                  <label htmlFor="admin-codigo">Código QR / Manual *</label>
                  <input
                    id="admin-codigo"
                    type="text"
                    maxLength={6}
                    placeholder="ANG008"
                    value={form.codigo}
                    onChange={(e) => setForm({ ...form, codigo: e.target.value.toUpperCase() })}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="admin-emoji">Ícono (Emoji)</label>
                  <input
                    id="admin-emoji"
                    type="text"
                    maxLength={4}
                    placeholder="🌿"
                    value={form.emoji}
                    onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="admin-nombre">Nombre de la estación *</label>
                <input
                  id="admin-nombre"
                  type="text"
                  placeholder="Ej. Estación Mirador del Embalse"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="admin-form-row-2">
                <div className="admin-field">
                  <label htmlFor="admin-categoria">Categoría *</label>
                  <select
                    id="admin-categoria"
                    value={form.categoria}
                    onChange={(e) => handleCategoriaChange(e.target.value)}
                  >
                    <option value="Flora">Flora</option>
                    <option value="Fauna">Fauna</option>
                    <option value="Energía">Energía</option>
                  </select>
                </div>

                <div className="admin-field">
                  <label htmlFor="admin-subcategoria">Subcategoría</label>
                  <input
                    id="admin-subcategoria"
                    type="text"
                    placeholder="Ej. Aves acuáticas"
                    value={form.subcategoria}
                    onChange={(e) => setForm({ ...form, subcategoria: e.target.value })}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="admin-descripcion">Descripción educativa *</label>
                <textarea
                  id="admin-descripcion"
                  rows={4}
                  placeholder="Describe lo que el visitante aprenderá en esta estación..."
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  required
                />
              </div>

              {/* Sección opcional de ficha de especie */}
              <button
                type="button"
                className="admin-toggle-ficha"
                onClick={() => setMostrarFicha((v) => !v)}
              >
                {mostrarFicha ? '▾ Ocultar ficha de especie (opcional)' : '▸ Agregar ficha de especie (opcional)'}
              </button>

              {mostrarFicha && (
                <div className="admin-ficha-box">
                  <div className="admin-form-row-2">
                    <div className="admin-field">
                      <label htmlFor="admin-comun">Nombre común</label>
                      <input
                        id="admin-comun"
                        type="text"
                        placeholder="Ej. Cisne de cuello negro"
                        value={form.nombreComun}
                        onChange={(e) => setForm({ ...form, nombreComun: e.target.value })}
                      />
                    </div>
                    <div className="admin-field">
                      <label htmlFor="admin-cientifico">Nombre científico</label>
                      <input
                        id="admin-cientifico"
                        type="text"
                        placeholder="Ej. Cygnus melancoryphus"
                        value={form.nombreCientifico}
                        onChange={(e) => setForm({ ...form, nombreCientifico: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="admin-field">
                    <label htmlFor="admin-carac">Características</label>
                    <textarea
                      id="admin-carac"
                      rows={2}
                      value={form.caracteristicas}
                      onChange={(e) => setForm({ ...form, caracteristicas: e.target.value })}
                    />
                  </div>
                  <div className="admin-form-row-2">
                    <div className="admin-field">
                      <label htmlFor="admin-habitat">Hábitat</label>
                      <input
                        id="admin-habitat"
                        type="text"
                        value={form.habitat}
                        onChange={(e) => setForm({ ...form, habitat: e.target.value })}
                      />
                    </div>
                    <div className="admin-field">
                      <label htmlFor="admin-alim">Alimentación</label>
                      <input
                        id="admin-alim"
                        type="text"
                        value={form.alimentacion}
                        onChange={(e) => setForm({ ...form, alimentacion: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="admin-form-actions">
                <button type="button" className="btn btn-ghost" onClick={cerrarFormulario}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear estación'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Listado de estaciones */}
        <p className="section-title">
          Estaciones activas ({stations.length})
        </p>

        {cargando ? (
          <p style={{ textAlign: 'center', color: 'var(--ink-soft)', padding: '24px 0' }}>
            Cargando catálogo…
          </p>
        ) : stations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <h2>No hay estaciones</h2>
            <p>Agrega una estación nueva o restablece el catálogo inicial.</p>
          </div>
        ) : (
          <div className="admin-list">
            {stations.map((est) => {
              const confirmando = confirmarBorrarId === est.id_estacion;
              return (
                <article key={est.id_estacion} className="admin-station-card">
                  <div className="admin-station-top">
                    <div
                      className="station-card-icon"
                      style={{ background: est.colorBg, color: est.colorText }}
                      aria-hidden="true"
                    >
                      {est.emoji}
                    </div>
                    <div className="admin-station-info">
                      <div className="admin-station-meta">
                        <span className="admin-code-tag">{est.codigo}</span>
                        <span className={`chip chip-${est.categoria === 'Energía' ? 'energia' : est.categoria.toLowerCase()}`}>
                          {est.categoria}
                        </span>
                      </div>
                      <h3>{est.nombre}</h3>
                      <p className="admin-station-desc">{est.descripcion}</p>
                    </div>
                  </div>

                  {confirmando ? (
                    <div className="admin-confirm-bar">
                      <span>¿Eliminar «{est.nombre}»?</span>
                      <div className="admin-confirm-btns">
                        <button
                          type="button"
                          className="btn btn-ghost admin-btn-sm"
                          onClick={() => setConfirmarBorrarId(null)}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleEliminar(est)}
                        >
                          Sí, eliminar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="admin-card-actions">
                      <Link
                        to={`/estacion/${est.id_estacion}`}
                        className="btn btn-ghost admin-btn-sm"
                      >
                        👁️ Ver
                      </Link>
                      <button
                        type="button"
                        className="btn btn-secondary admin-btn-sm"
                        onClick={() => abrirEdicion(est)}
                      >
                        ✏️ Editar
                      </button>
                      <button
                        type="button"
                        className="btn admin-btn-danger-outline admin-btn-sm"
                        onClick={() => setConfirmarBorrarId(est.id_estacion)}
                      >
                        🗑️ Eliminar
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Restablecer catálogo */}
        <div className="admin-reset-box">
          {confirmarReset ? (
            <div className="admin-confirm-bar">
              <span>¿Restaurar las 7 estaciones originales? Se perderán cambios personalizados.</span>
              <div className="admin-confirm-btns">
                <button
                  type="button"
                  className="btn btn-ghost admin-btn-sm"
                  onClick={() => setConfirmarReset(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn admin-btn-danger admin-btn-sm"
                  onClick={handleRestablecer}
                >
                  Restablecer
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={() => setConfirmarReset(true)}
            >
              ↺ Restablecer catálogo inicial (ANG001–ANG007)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
