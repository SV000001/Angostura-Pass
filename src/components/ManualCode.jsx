/**
 * ManualCode.jsx — Modal de ingreso de código manual (contingencia)
 *
 * Se muestra cuando el QR no puede leerse (luz, daño en la etiqueta, etc.).
 * El visitante escribe el código alfanumérico impreso en la señal (ej: ANG001).
 */

import { useState } from 'react';

/**
 * @param {function} onConfirm  - Callback con el código ingresado (string)
 * @param {function} onClose    - Callback para cerrar el modal
 */
export default function ManualCode({ onConfirm, onClose }) {
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const valor = codigo.trim().toUpperCase();

    if (!valor) {
      setError('Por favor ingresa el código de la estación.');
      return;
    }

    if (!/^ANG\d{3}$/i.test(valor)) {
      setError('Formato inválido. El código debe ser ANG001, ANG002, etc.');
      return;
    }

    setError('');
    onConfirm(valor);
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Ingreso manual de código"
      onClick={(e) => {
        // Cerrar al tocar fuera del modal
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <p className="modal-title">🔢 Ingresa el código manualmente</p>

        <p style={{ fontSize: '0.9rem', color: '#757575', marginBottom: '16px', textAlign: 'center' }}>
          Busca el código impreso en la señal de la estación (ej.{' '}
          <strong>ANG001</strong>).
        </p>

        <form onSubmit={handleSubmit}>
          <input
            className="modal-input"
            type="text"
            inputMode="text"
            autoCapitalize="characters"
            autoCorrect="off"
            autoComplete="off"
            spellCheck="false"
            maxLength={6}
            placeholder="ANG001"
            value={codigo}
            onChange={(e) => {
              setCodigo(e.target.value.toUpperCase());
              setError('');
            }}
            aria-label="Código de la estación"
            autoFocus
          />

          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ flex: 1 }}
            >
              Registrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
