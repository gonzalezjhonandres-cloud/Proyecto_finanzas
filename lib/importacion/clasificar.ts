/**
 * Etapa 3: CLASIFICAR (Reglas Deterministas sin IA Externa)
 * Asigna Tipo, Categoría, Subcategoría y la palabra detonante según las reglas oficiales.
 * Si ninguna regla coincide o si hay conflicto entre categorías diferentes,
 * el estado se establece estrictamente en 'PENDIENTE'.
 * Función pura sin efectos secundarios.
 */

import { REGLAS_OFICIALES, normalizarTexto } from './reglas';
import {
  MovimientoClasificado,
  MovimientoReducido,
  ReglaClasificacion,
} from './tipos';

/**
 * Clasifica un movimiento individual contra el diccionario de reglas deterministas.
 */
export function clasificarMovimientoIndividual(
  movimiento: MovimientoReducido,
  reglas: ReglaClasificacion[] = REGLAS_OFICIALES
): MovimientoClasificado {
  const descripcionNorm = normalizarTexto(movimiento.descripcion);

  // Buscar todas las reglas coincidentes
  const coincidencias: ReglaClasificacion[] = [];
  for (const regla of reglas) {
    const patronNorm = normalizarTexto(regla.patron);
    // Verificar si la palabra o frase clave está contenida como palabra completa o subcadena clave
    // Usamos delimitadores de palabra o contención según longitud
    const regex = new RegExp(`(^|\\W)${patronNorm}(\\W|$)`, 'i');
    if (regex.test(descripcionNorm) || descripcionNorm.includes(patronNorm)) {
      coincidencias.push(regla);
    }
  }

  // 1. Caso sin coincidencia
  if (coincidencias.length === 0) {
    return {
      ...movimiento,
      tipo: movimiento.tipoSugerido ?? 'GASTO',
      categoria: 'PENDIENTE',
      subcategoria: null,
      palabraDetonante: null,
      estadoClasificacion: 'PENDIENTE',
    };
  }

  // 2. Verificar posibles conflictos entre categorías o tipos distintos
  const categoriasDistintas = new Set(coincidencias.map((c) => c.categoria));
  const tiposDistintos = new Set(coincidencias.map((c) => c.tipo));

  if (categoriasDistintas.size > 1 || tiposDistintos.size > 1) {
    // Conflicto de categorización: no se fuerza ninguna categoría
    return {
      ...movimiento,
      tipo: movimiento.tipoSugerido ?? coincidencias[0].tipo,
      categoria: 'PENDIENTE',
      subcategoria: null,
      palabraDetonante: `Conflicto entre: ${coincidencias.map((c) => c.patron).join(', ')}`,
      estadoClasificacion: 'PENDIENTE',
    };
  }

  // 3. Coincidencia unívoca y consistente
  const reglaSeleccionada = coincidencias[0];

  return {
    ...movimiento,
    tipo: reglaSeleccionada.tipo,
    categoria: reglaSeleccionada.categoria,
    subcategoria: reglaSeleccionada.subcategoria ?? null,
    palabraDetonante: reglaSeleccionada.patron,
    estadoClasificacion: 'CLASIFICADO',
  };
}

/**
 * Clasifica un lote completo de movimientos reducidos.
 *
 * @param movimientos Lista de movimientos reducidos en la Etapa 2
 * @param reglas Diccionario opcional de reglas (por defecto REGLAS_OFICIALES)
 * @returns Lista de movimientos clasificados o marcados como PENDIENTE
 */
export function clasificar(
  movimientos: MovimientoReducido[],
  reglas: ReglaClasificacion[] = REGLAS_OFICIALES
): MovimientoClasificado[] {
  if (!Array.isArray(movimientos)) {
    return [];
  }

  return movimientos.map((mov) => clasificarMovimientoIndividual(mov, reglas));
}

// Alias para compatibilidad técnica con ESPECIFICACION.md
export const clasificarMovimientos = clasificar;
