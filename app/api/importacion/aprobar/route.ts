/**
 * Endpoint de API: POST /api/importacion/aprobar
 * Etapa 6: REVISAR Y APROBAR.
 * Guardrail estricto de custodia humana: persiste el lote de movimientos únicamente si:
 *   1. Todos los cuatro controles de integridad están conformes (en Verde).
 *   2. Ningún movimiento se encuentra en estado 'PENDIENTE'.
 *   3. Todos los montos son mayores a cero y las fechas son válidas.
 * Si alguna condición no se cumple, rechaza la operación con código HTTP 400 y detalla los fallos.
 */

import { NextResponse } from 'next/server';
import { repositorioMovimientos } from '@/lib/datos/repositorio';
import {
  MetadatosDeclarados,
  MovimientoClasificado,
  NuevoMovimientoDTO,
  validarParaAprobacion,
  verificar,
} from '@/lib/importacion';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { movimientos, declarados } = body as {
      movimientos?: MovimientoClasificado[];
      declarados?: MetadatosDeclarados;
    };

    if (!Array.isArray(movimientos) || movimientos.length === 0) {
      return NextResponse.json(
        {
          exito: false,
          mensaje: 'El cuerpo debe incluir un arreglo "movimientos" con al menos un elemento.',
        },
        { status: 400 }
      );
    }

    if (
      !declarados ||
      typeof declarados.cantidadMovimientos !== 'number' ||
      typeof declarados.totalIngresos !== 'number' ||
      typeof declarados.totalGastos !== 'number'
    ) {
      return NextResponse.json(
        {
          exito: false,
          mensaje:
            'Los datos de control declarados ("cantidadMovimientos", "totalIngresos", "totalGastos") son obligatorios.',
        },
        { status: 400 }
      );
    }

    // 1. Ejecutar verificación matemática de integridad de los 4 controles
    const resultadoVerificacion = verificar(movimientos, declarados);

    // 2. Ejecutar validación de guardrails de aprobación
    const validacion = validarParaAprobacion(movimientos, resultadoVerificacion);

    if (!validacion.valido) {
      return NextResponse.json(
        {
          exito: false,
          mensaje:
            'Bloqueo de aprobación: No se pueden guardar los movimientos porque existen controles fallidos o movimientos pendientes de clasificación.',
          errores: validacion.errores,
          verificacion: resultadoVerificacion,
        },
        { status: 400 }
      );
    }

    // 3. Transformar a DTOs de persistencia con descripciones sanitizadas
    const lotePersistencia: NuevoMovimientoDTO[] = movimientos.map((mov) => ({
      id: mov.id,
      fecha: mov.fecha,
      tipo: mov.tipo,
      categoria: mov.categoria as any,
      subcategoria: mov.subcategoria,
      monto: mov.monto,
      descripcion: mov.descripcion, // Sanitizada con '***' para privacidad
    }));

    // 4. Persistir en la capa de acceso a datos (modo local en memoria)
    const guardados = await repositorioMovimientos.guardarLote(lotePersistencia);

    return NextResponse.json(
      {
        exito: true,
        mensaje: `Se aprobaron y guardaron exitosamente ${guardados.length} movimientos en el período.`,
        cantidadGuardada: guardados.length,
        movimientos: guardados,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        exito: false,
        mensaje: 'Error interno del servidor al procesar la aprobación de movimientos.',
        detalle: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
