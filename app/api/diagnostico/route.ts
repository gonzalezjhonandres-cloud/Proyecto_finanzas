/**
 * Endpoint de API: GET /api/diagnostico
 * Calcula el balance financiero mensual y la resiliencia del colchón según la regla 50/30/20.
 */

import { NextResponse } from 'next/server';
import { repositorioMovimientos } from '@/lib/datos/repositorio';
import { calcularDiagnostico } from '@/lib/diagnostico';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mesParam = searchParams.get('mes');
    const anioParam = searchParams.get('anio');

    const fechaActual = new Date();
    const mes = mesParam ? parseInt(mesParam, 10) : fechaActual.getMonth() + 1;
    const anio = anioParam ? parseInt(anioParam, 10) : fechaActual.getFullYear();

    if (isNaN(mes) || mes < 1 || mes > 12 || isNaN(anio) || anio < 2000) {
      return NextResponse.json(
        {
          exito: false,
          mensaje: 'Los parámetros "mes" (1-12) y "anio" (>= 2000) deben ser números válidos.',
        },
        { status: 400 }
      );
    }

    // Consultar movimientos del período desde el repositorio activo
    const movimientos = await repositorioMovimientos.obtenerPorPeriodo(mes, anio);

    // Calcular el acumulado histórico del colchón
    // El histórico del repositorio ya incluye los aportes de este mes; se restan aquí
    // porque calcularDiagnostico los vuelve a sumar (evita contar el colchón dos veces).
    const historicoTotal = await repositorioMovimientos.obtenerHistoricoColchon();
    const colchonDelMes = movimientos
      .filter((m) => m.categoria === 'AHORRO_INVERSION' && m.subcategoria === 'COLCHON')
      .reduce((suma, m) => suma + m.monto, 0);
    const historicoColchon = Math.max(0, historicoTotal - colchonDelMes);

    // Calcular diagnóstico mensual con regla 50/30/20 y métrica de cobertura
    const diagnostico = calcularDiagnostico({
      movimientos,
      colchonAcumuladoHistorico: historicoColchon,
    });

    return NextResponse.json({
      exito: true,
      periodo: { mes, anio },
      diagnostico,
    });
  } catch (error) {
    return NextResponse.json(
      {
        exito: false,
        mensaje: 'Error interno al calcular el diagnóstico del mes.',
        detalle: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
