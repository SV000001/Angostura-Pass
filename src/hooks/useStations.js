import { useCallback, useEffect, useState } from 'react';
import defaultStations from '../data/stations';
import { obtenerEstaciones } from '../services/stationService';
import { ESTACIONES_ACTUALIZADAS_EVENTO } from '../services/appEvents';

/**
 * Hook reactivo para leer las estaciones desde IndexedDB y actualizarse
 * automáticamente cuando se agregan, editan o eliminan desde /admin.
 */
export default function useStations() {
  const [stations, setStations] = useState(defaultStations);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    try {
      const lista = await obtenerEstaciones();
      setStations(lista);
    } catch (error) {
      console.error('No se pudieron cargar las estaciones locales:', error);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let vigente = true;

    async function cargarInicial() {
      try {
        const lista = await obtenerEstaciones();
        if (vigente) setStations(lista);
      } catch (error) {
        console.error('No se pudieron cargar las estaciones locales:', error);
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarInicial();
    window.addEventListener(ESTACIONES_ACTUALIZADAS_EVENTO, recargar);
    return () => {
      vigente = false;
      window.removeEventListener(ESTACIONES_ACTUALIZADAS_EVENTO, recargar);
    };
  }, [recargar]);

  return { stations, cargando, recargar };
}
