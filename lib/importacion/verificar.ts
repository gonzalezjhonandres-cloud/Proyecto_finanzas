/**
 * Etapa 4: VERIFICAR (Cuatro Controles de Integridad Estricta)
 * Valida matemáticamente los 4 controles frente a los datos declarados en el extracto:
 *   (a) Control A: Cantidad de registros parseados vs cantidad declarada.
 *   (b) Control B: Unicidad estricta de identificadores (sin duplicados).
 *   (c) Control C: Cantidad de identificadores únicos vs cantidad declarada.
 *   (d) Control D: Balance aritmético exacto de ingresos y de gastos.
 * Función pura sin efectos secundarios.
 */

import {
  EstadoControl,
  MetadatosDeclarados,
  MovimientoClasificado,
  ResultadoVerificacion,
} from './tipos';

/**
 * Redondea un número a 2 decimales para evitar inconsistencias de punto flotante.
 */
function redondear2Dec(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Formatea un monto numérico a moneda para mensajes amigables.
 */
function formatearMoneda(monto: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(monto);
}

/**
 * Ejecuta los cuatro controles de integridad estricta.
 *
 * @param movimientos Lote de movimientos clasificados
 * @param declarados Cifras de control declaradas según el extracto bancario
 * @returns Resultado del diagnóstico de los 4 controles con estados Verde/Rojo y deltas
 */
export function verificar(
  movimientos: MovimientoClasificado[],
  declarados: MetadatosDeclarados
): ResultadoVerificacion {
  const cantidadRegistros = movimientos.length;

  // 1. Control A: Cantidad de Registros
  const deltaA = cantidadRegistros - declarados.cantidadMovimientos;
  const conformeA = deltaA === 0;
  const controlA: EstadoControl = {
    conforme: conformeA,
    declarado: declarados.cantidadMovimientos,
    calculado: cantidadRegistros,
    diferencia: deltaA,
    mensaje: conformeA
      ? `Conforme: Se encontraron exactamente ${cantidadRegistros} registros.`
      : `Discrepancia en cantidad de líneas: Procesadas ${cantidadRegistros} | Declaradas en extracto: ${declarados.cantidadMovimientos} (Diferencia: ${deltaA > 0 ? '+' : ''}${deltaA}).`,
  };

  // 2. Control B: Unicidad de Identificadores (IDs)
  const conteoIDs: Record<string, number> = {};
  for (const mov of movimientos) {
    conteoIDs[mov.id] = (conteoIDs[mov.id] || 0) + 1;
  }

  const idsDuplicados: string[] = [];
  for (const [id, count] of Object.entries(conteoIDs)) {
    if (count > 1) {
      idsDuplicados.push(`ID "${id}" aparece ${count} veces`);
    }
  }

  const conformeB = idsDuplicados.length === 0;
  const controlB: EstadoControl = {
    conforme: conformeB,
    declarado: 0,
    calculado: idsDuplicados.length,
    diferencia: idsDuplicados.length,
    mensaje: conformeB
      ? 'Conforme: Todos los identificadores son únicos (sin duplicados).'
      : `Discrepancia de unicidad: Se detectaron ${idsDuplicados.length} IDs repetidos en el archivo.`,
    detalles: idsDuplicados,
  };

  // 3. Control C: Coincidencia de IDs Únicos frente a lo declarado
  const idsUnicosTotal = Object.keys(conteoIDs).length;
  const deltaC = idsUnicosTotal - declarados.cantidadMovimientos;
  const conformeC = deltaC === 0;
  const controlC: EstadoControl = {
    conforme: conformeC,
    declarado: declarados.cantidadMovimientos,
    calculado: idsUnicosTotal,
    diferencia: deltaC,
    mensaje: conformeC
      ? `Conforme: Los ${idsUnicosTotal} IDs únicos coinciden con el conteo declarado.`
      : `Discrepancia en IDs únicos: Conteo de IDs distintos: ${idsUnicosTotal} | Declarados: ${declarados.cantidadMovimientos} (Diferencia: ${deltaC > 0 ? '+' : ''}${deltaC}).`,
  };

  // 4. Control D: Balance Aritmético de Ingresos y Gastos
  let sumaIngresos = 0;
  let sumaGastos = 0;

  for (const mov of movimientos) {
    if (mov.tipo === 'INGRESO') {
      sumaIngresos += mov.monto;
    } else {
      sumaGastos += mov.monto;
    }
  }

  sumaIngresos = redondear2Dec(sumaIngresos);
  sumaGastos = redondear2Dec(sumaGastos);
  const totalIngresosDeclarado = redondear2Dec(declarados.totalIngresos);
  const totalGastosDeclarado = redondear2Dec(declarados.totalGastos);

  const difIngresos = redondear2Dec(sumaIngresos - totalIngresosDeclarado);
  const conformeIngresos = Math.abs(difIngresos) < 0.01;

  const controlD_Ingresos: EstadoControl = {
    conforme: conformeIngresos,
    declarado: totalIngresosDeclarado,
    calculado: sumaIngresos,
    diferencia: difIngresos,
    mensaje: conformeIngresos
      ? `Conforme: La suma de ingresos (${formatearMoneda(sumaIngresos)}) coincide exactamente.`
      : `Discrepancia en Ingresos: Suma calculada: ${formatearMoneda(sumaIngresos)} | Declarada en extracto: ${formatearMoneda(totalIngresosDeclarado)} | Diferencia: ${difIngresos > 0 ? '+' : ''}${formatearMoneda(difIngresos)}.`,
  };

  const difGastos = redondear2Dec(sumaGastos - totalGastosDeclarado);
  const conformeGastos = Math.abs(difGastos) < 0.01;

  const controlD_Gastos: EstadoControl = {
    conforme: conformeGastos,
    declarado: totalGastosDeclarado,
    calculado: sumaGastos,
    diferencia: difGastos,
    mensaje: conformeGastos
      ? `Conforme: La suma de gastos (${formatearMoneda(sumaGastos)}) coincide exactamente.`
      : `Discrepancia en Gastos: Suma calculada: ${formatearMoneda(sumaGastos)} | Declarada en extracto: ${formatearMoneda(totalGastosDeclarado)} | Diferencia: ${difGastos > 0 ? '+' : ''}${formatearMoneda(difGastos)}.`,
  };

  const controlesConformes =
    conformeA && conformeB && conformeC && conformeIngresos && conformeGastos;

  return {
    controlesConformes,
    controlA,
    controlB,
    controlC,
    controlD_Ingresos,
    controlD_Gastos,
  };
}

// Alias para compatibilidad técnica con ESPECIFICACION.md
export const verificarIntegridad = verificar;
