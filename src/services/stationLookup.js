import stations from '../data/stations';
import { obtenerEstaciones } from './stationService';

/** Busca una estación de forma síncrona en el catálogo base (fallback). */
export function buscarEstacionPorCodigo(valor) {
  if (typeof valor !== 'string' || !valor.trim()) return null;

  const normalizado = valor.trim().toUpperCase();
  const coincidencia = normalizado.match(/ANG\d{3}/);
  if (!coincidencia) return null;

  const codigo = coincidencia[0];
  return stations.find((estacion) => estacion.codigo.toUpperCase() === codigo) ?? null;
}

/** Busca una estación en el catálogo dinámico almacenado en IndexedDB. */
export async function buscarEstacionPorCodigoAsync(valor) {
  if (typeof valor !== 'string' || !valor.trim()) return null;

  const normalizado = valor.trim().toUpperCase();
  const coincidencia = normalizado.match(/ANG\d{3}/);
  if (!coincidencia) return null;

  const codigo = coincidencia[0];
  const lista = await obtenerEstaciones();
  return lista.find((estacion) => estacion.codigo.toUpperCase() === codigo) ?? null;
}
