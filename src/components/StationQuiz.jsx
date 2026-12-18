import { useState } from 'react';
import { Link } from 'react-router-dom';
import { prepararPreguntas, QUIZ_ACIERTOS_MINIMOS, tieneQuiz } from '../data/quizzes';
import useAlbumEstado from '../hooks/useAlbumEstado';
import { aprobarQuiz, contarEspeciesDeEstacion } from '../services/albumService';

/**
 * Mini quiz de una estación. Se responde después de registrar la visita y,
 * al aprobarlo (QUIZ_ACIERTOS_MINIMOS aciertos), desbloquea las especies del Álbum.
 */
export default function StationQuiz({ idEstacion, visitada }) {
  const { estado } = useAlbumEstado();
  const [preguntas, setPreguntas] = useState(() => prepararPreguntas(idEstacion));
  const [respuestas, setRespuestas] = useState({});   // { índicePregunta: índiceOpción }
  const [resultado, setResultado] = useState(null);   // null | { aciertos, total, aprobado }
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  if (!tieneQuiz(idEstacion)) return null;

  const cantidad = estado ? contarEspeciesDeEstacion(estado, idEstacion) : 0;
  const yaAprobado = Boolean(estado?.quizAprobados.has(idEstacion));

  /* Aún no registró la visita */
  if (!visitada) {
    return (
      <div className="quiz-card quiz-card-bloqueado">
        <p className="quiz-title">🧩 Mini quiz de la estación</p>
        <p className="quiz-text">
          Registra tu visita para responder 3 preguntas y desbloquear {cantidad || 10} especies de tu Álbum.
        </p>
      </div>
    );
  }

  /* Quiz ya aprobado (y no está viendo el resultado de este intento) */
  if (yaAprobado && !resultado) {
    return (
      <div className="quiz-card quiz-card-ok">
        <p className="quiz-title">✅ Quiz aprobado</p>
        <p className="quiz-text">Desbloqueaste {cantidad} especies en tu Álbum.</p>
        <Link to="/album" className="btn btn-secondary btn-full">🦋 Ver mi Álbum</Link>
      </div>
    );
  }

  const todasRespondidas = preguntas.every((_, i) => respuestas[i] !== undefined);

  async function comprobar() {
    setError('');
    const aciertos = preguntas.filter((p, i) => p.opciones[respuestas[i]]?.correcta).length;
    const aprobado = aciertos >= QUIZ_ACIERTOS_MINIMOS;
    setGuardando(true);
    try {
      if (aprobado) await aprobarQuiz(idEstacion, { aciertos, total: preguntas.length });
      setResultado({ aciertos, total: preguntas.length, aprobado });
    } catch {
      setError('No se pudo guardar el resultado. Inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  function reintentar() {
    setPreguntas(prepararPreguntas(idEstacion));
    setRespuestas({});
    setResultado(null);
    setError('');
  }

  const bloqueado = Boolean(resultado);

  return (
    <div className="quiz-card" aria-label="Mini quiz de la estación">
      <p className="quiz-title">🧩 Mini quiz · desbloquea {cantidad || 10} especies</p>
      <p className="quiz-text">
        Responde las {preguntas.length} preguntas. Necesitas {QUIZ_ACIERTOS_MINIMOS} aciertos y puedes intentarlo las veces que quieras.
      </p>

      {preguntas.map((p, i) => (
        <fieldset className="quiz-pregunta" key={p.pregunta} disabled={bloqueado}>
          <legend>{i + 1}. {p.pregunta}</legend>
          {p.opciones.map((o, j) => {
            const elegida = respuestas[i] === j;
            let clase = 'quiz-opcion';
            if (elegida) clase += ' elegida';
            if (bloqueado && o.correcta) clase += ' correcta';
            if (bloqueado && elegida && !o.correcta) clase += ' incorrecta';
            return (
              <label className={clase} key={o.texto}>
                <input
                  type="radio"
                  name={`quiz-${idEstacion}-${i}`}
                  checked={elegida}
                  onChange={() => setRespuestas((r) => ({ ...r, [i]: j }))}
                />
                <span>{o.texto}</span>
              </label>
            );
          })}
          {bloqueado && (
            <p className="quiz-explicacion">
              {p.opciones[respuestas[i]]?.correcta ? '✔ Correcto. ' : '✘ '}
              {p.explicacion}
            </p>
          )}
        </fieldset>
      ))}

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {!resultado && (
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={comprobar}
          disabled={!todasRespondidas || guardando}
        >
          {guardando ? 'Guardando…' : 'Comprobar respuestas'}
        </button>
      )}

      {resultado && (
        <div role="status" aria-live="polite">
          <div className={`alert ${resultado.aprobado ? 'alert-success' : 'alert-info'}`}>
            {resultado.aprobado
              ? `🎉 ¡Aprobado con ${resultado.aciertos} de ${resultado.total}! Desbloqueaste ${cantidad} especies en tu Álbum.`
              : `Acertaste ${resultado.aciertos} de ${resultado.total}. Necesitas ${QUIZ_ACIERTOS_MINIMOS}. ¡Lee las explicaciones e inténtalo otra vez!`}
          </div>
          {resultado.aprobado ? (
            <Link to="/album" className="btn btn-primary btn-full">🦋 Ver mi Álbum</Link>
          ) : (
            <button type="button" className="btn btn-primary btn-full" onClick={reintentar}>
              Intentar de nuevo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
