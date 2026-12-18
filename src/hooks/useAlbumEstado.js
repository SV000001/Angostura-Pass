import { useCallback, useEffect, useState } from 'react';
import { obtenerEstadoAlbum, ALBUM_CAMBIO_EVENTO } from '../services/albumService';
import {
  VISITA_REGISTRADA_EVENTO,
  SINCRONIZACION_ACTUALIZADA_EVENTO,
} from '../services/appEvents';
import { PERFIL_CAMBIO_EVENTO } from '../services/profileService';

/**
 * Estado del álbum del perfil activo. Se actualiza solo cuando se registra una
 * visita, cambia el perfil, termina una sincronización o se marcan especies como vistas.
 */
export default function useAlbumEstado() {
  const [estado, setEstado] = useState(null);

  const recargar = useCallback(async () => {
    try {
      setEstado(await obtenerEstadoAlbum());
    } catch {
      setEstado(null);
    }
  }, []);

  useEffect(() => {
    let vivo = true;

    async function cargar() {
      try {
        const nuevo = await obtenerEstadoAlbum();
        if (vivo) setEstado(nuevo);
      } catch {
        if (vivo) setEstado(null);
      }
    }

    cargar();
    const eventos = [
      VISITA_REGISTRADA_EVENTO,
      PERFIL_CAMBIO_EVENTO,
      SINCRONIZACION_ACTUALIZADA_EVENTO,
      ALBUM_CAMBIO_EVENTO,
    ];
    eventos.forEach((e) => window.addEventListener(e, cargar));

    return () => {
      vivo = false;
      eventos.forEach((e) => window.removeEventListener(e, cargar));
    };
  }, []);

  return { estado, recargar };
}
