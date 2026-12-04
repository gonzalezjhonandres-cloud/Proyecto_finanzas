/**
 * Módulo central de importación asistida de movimientos.
 * Finanzas Claras - Pipeline de 6 Etapas Puras.
 */

export * from './tipos';
export * from './reglas';
export * from './recibir';
export * from './reducirDatos';
export * from './clasificar';
export * from './verificar';
export * from './resumir';

import { clasificar } from './clasificar';
import { recibir } from './recibir';
import { reducirDatos } from './reducirDatos';
import { resumir } from './resumir';
import {
  MetadatosDeclarados,
  MovimientoClasificado,
  ResultadoVerificacion,
  ResumenImportacion,
} from './tipos';
import { verificar } from './verificar';

export interface ResultadoPrevisualizacion {
  movimientos: MovimientoClasificado[];
  verificacion: ResultadoVerificacion;
  resumen: ResumenImportacion;
  erroresSintacticos: string[];
}

/**
 * Pipeline completo de previsualización (Etapas 1 a 5).
 * Función pura sin efectos secundarios, no persiste nada.
 *
 * @param rawText Texto copiado por el usuario con formato "ID; fecha; descripción; valor"
 * @param declarados Parámetros declarados del extracto
 * @returns Movimientos clasificados, diagnóstico de los 4 controles, resumen agrupado y errores de sintaxis
 */
export function pipelinePrevisualizar(
  rawText: string,
  declarados: MetadatosDeclarados
): ResultadoPrevisualizacion {
  // Etapa 1: RECIBIR
  const resultadoRecibir = recibir(rawText, declarados);

  // Etapa 2: REDUCIR DATOS
  const movimientosReducidos = reducirDatos(resultadoRecibir.movimientos);

  // Etapa 3: CLASIFICAR
  const movimientosClasificados = clasificar(movimientosReducidos);

  // Etapa 4: VERIFICAR
  const verificacion = verificar(movimientosClasificados, declarados);

  // Etapa 5: RESUMIR
  const resumen = resumir(movimientosClasificados);

  return {
    movimientos: movimientosClasificados,
    verificacion,
    resumen,
    erroresSintacticos: resultadoRecibir.erroresSintacticos,
  };
}

/**
 * Guardrail de validación para aprobación (Etapa 6).
 * Verifica que todos los 4 controles estén conformes y no exista ninguna fila PENDIENTE.
 */
export function validarParaAprobacion(
  movimientos: MovimientoClasificado[],
  verificacion: ResultadoVerificacion
): { valido: boolean; errores: string[] } {
  const errores: string[] = [];

  if (!verificacion.controlesConformes) {
    if (!verificacion.controlA.conforme) {
      errores.push(`Control A fallido: ${verificacion.controlA.mensaje}`);
    }
    if (!verificacion.controlB.conforme) {
      errores.push(`Control B fallido: ${verificacion.controlB.mensaje}`);
    }
    if (!verificacion.controlC.conforme) {
      errores.push(`Control C fallido: ${verificacion.controlC.mensaje}`);
    }
    if (!verificacion.controlD_Ingresos.conforme) {
      errores.push(`Control D (Ingresos) fallido: ${verificacion.controlD_Ingresos.mensaje}`);
    }
    if (!verificacion.controlD_Gastos.conforme) {
      errores.push(`Control D (Gastos) fallido: ${verificacion.controlD_Gastos.mensaje}`);
    }
  }

  const pendientes = movimientos.filter(
    (m) => m.categoria === 'PENDIENTE' || m.estadoClasificacion === 'PENDIENTE'
  );

  if (pendientes.length > 0) {
    errores.push(
      `Existen ${pendientes.length} movimiento(s) con categoría 'PENDIENTE'. IDs pendientes: ${pendientes.map((m) => m.id).join(', ')}.`
    );
  }

  // Validación de montos > 0 y fechas
  const invalidos = movimientos.filter((m) => !m.monto || m.monto <= 0 || !m.fecha);
  if (invalidos.length > 0) {
    errores.push(
      `Existen ${invalidos.length} movimiento(s) con montos menores o iguales a cero o fechas faltantes.`
    );
  }

  return {
    valido: errores.length === 0,
    errores,
  };
}
