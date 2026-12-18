/**
 * ErrorBoundary.jsx — Captura errores de renderizado en componentes hijos.
 * Evita que un crash deje la pantalla completamente en blanco.
 */

import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // En producción se podría enviar a un servicio de logs
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div style={{
            padding: '32px 20px',
            textAlign: 'center',
            color: 'var(--ink-soft, #6b7280)',
          }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>⚠️</div>
            <p style={{ fontWeight: 700, color: 'var(--ink, #1c1c1e)', marginBottom: 8 }}>
              Ocurrió un error inesperado
            </p>
            <p style={{ fontSize: '0.88rem', marginBottom: 20 }}>
              {this.state.error?.message ?? String(this.state.error)}
            </p>
            <button
              className="btn btn-secondary"
              onClick={() => this.setState({ error: null })}
            >
              Reintentar
            </button>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
