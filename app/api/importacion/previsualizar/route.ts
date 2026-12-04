/**
 * Endpoint de API: POST /api/importacion/previsualizar
 * Ejecuta el pipeline completo de previsualización (Etapas 1 a 5) de forma pura,
 * sin efectos secundarios y sin persistir nada en la base de datos o almacenamiento.
 */

import { NextResponse } from 'next/server';
import { MetadatosDeclarados, pipelinePrevisualizar } from '@/lib/importacion';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { rawText, declarados } = body as {
      rawText?: string;
      declarados?: MetadatosDeclarados;
    };

    if (typeof rawText !== 'string') {
      return NextResponse.json(
        {
          exito: false,
          mensaje: 'El campo "rawText" es obligatorio y debe ser una cadena de texto.',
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
            'Los datos de control declarados ("cantidadMovimientos", "totalIngresos", "totalGastos") son requeridos y deben ser numéricos.',
        },
        { status: 400 }
      );
    }

    // Ejecución pura del pipeline sin efectos secundarios
    const resultado = pipelinePrevisualizar(rawText, declarados);

    return NextResponse.json(
      {
        exito: true,
        datos: resultado,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        exito: false,
        mensaje: 'Error interno al procesar la previsualización de movimientos.',
        detalle: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
