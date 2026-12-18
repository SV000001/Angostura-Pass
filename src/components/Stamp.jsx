/**
 * Stamp.jsx — Tarjeta de sello individual en el Pasaporte Digital
 *
 * Muestra el sello en color si la estación fue visitada,
 * o en gris/desactivado si aún no ha sido visitada.
 */

export default function Stamp({ station, visitado, fecha }) {
  return (
    <div
      className={`stamp-card ${visitado ? 'visitado' : 'bloqueado'}`}
      aria-label={
        visitado
          ? `Sello de ${station.nombre}, visitado el ${formatFecha(fecha)}`
          : `Sello de ${station.nombre} aún no obtenido`
      }
    >
      <div className="stamp-emoji" role="img" aria-hidden="true">
        {visitado ? station.emoji : '🔒'}
      </div>

      <p className="stamp-nombre">{station.nombre}</p>

      {visitado && fecha ? (
        <>
          <span className="stamp-visitado-label">✓ Visitado</span>
          <p className="stamp-fecha">{formatFecha(fecha)}</p>
        </>
      ) : (
        <p className="stamp-fecha">Pendiente</p>
      )}
    </div>
  );
}

/**
 * Formatea una fecha ISO a formato legible en español.
 * @param {string} isoString
 * @returns {string}
 */
function formatFecha(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}
