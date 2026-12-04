/**
 * Endpoint de API: /api/movimientos
 * Maneja la consulta, creación individual y eliminación de movimientos
 * en la Capa de Acceso a Datos (Modo Local).
 */

import { NextResponse } from 'next/server';
import { repositorioMovimientos } from '@/lib/datos/repositorio';
import {
  CategoriaMovimiento,
  NuevoMovimientoDTO,
  SubcategoriaMovimiento,
  TipoMovimiento,
} from '@/lib/importacion/tipos';
import { sanitizarDescripcion } from '@/lib/importacion/reducirDatos';

/**
 * GET /api/movimientos
 * Parámetros opcionales de búsqueda:
 *   - mes: número entre 1 y 12
 *   - anio: número de 4 dígitos (ej. 2026)
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mesParam = searchParams.get('mes');
    const anioParam = searchParams.get('anio');

    if (mesParam && anioParam) {
      const mes = parseInt(mesParam, 10);
      const anio = parseInt(anioParam, 10);

      if (isNaN(mes) || mes < 1 || mes > 12 || isNaN(anio) || anio < 2000) {
        return NextResponse.json(
          {
            exito: false,
            mensaje: 'Los parámetros "mes" (1-12) y "anio" (>= 2000) deben ser números válidos.',
          },
          { status: 400 }
        );
      }

      const movimientos = await repositorioMovimientos.obtenerPorPeriodo(mes, anio);
      return NextResponse.json({
        exito: true,
        periodo: { mes, anio },
        total: movimientos.length,
        movimientos,
      });
    }

    // Si no se especifican filtros, retorna todos los movimientos
    const todos = await repositorioMovimientos.obtenerTodos();
    return NextResponse.json({
      exito: true,
      total: todos.length,
      movimientos: todos,
    });
  } catch (error) {
    return NextResponse.json(
      {
        exito: false,
        mensaje: 'Error al consultar los movimientos.',
        detalle: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/movimientos
 * Permite registrar un movimiento individual validando sus restricciones de dominio.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id, fecha, tipo, categoria, subcategoria, monto, descripcion } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { exito: false, mensaje: 'El campo "id" es obligatorio y debe ser texto único.' },
        { status: 400 }
      );
    }

    if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return NextResponse.json(
        { exito: false, mensaje: 'El campo "fecha" es obligatorio con formato YYYY-MM-DD.' },
        { status: 400 }
      );
    }

    const tiposValidos: TipoMovimiento[] = ['INGRESO', 'GASTO'];
    if (!tiposValidos.includes(tipo)) {
      return NextResponse.json(
        { exito: false, mensaje: 'El campo "tipo" debe ser "INGRESO" o "GASTO".' },
        { status: 400 }
      );
    }

    const categoriasValidas: CategoriaMovimiento[] = [
      'INGRESO',
      'ESENCIALES',
      'AHORRO_INVERSION',
      'DISFRUTE',
      'IMPREVISTOS',
    ];
    if (!categoriasValidas.includes(categoria)) {
      return NextResponse.json(
        { exito: false, mensaje: `El campo "categoria" debe ser uno de: ${categoriasValidas.join(', ')}.` },
        { status: 400 }
      );
    }

    // Regla de consistencia tipo-categoría
    if (tipo === 'INGRESO' && categoria !== 'INGRESO') {
      return NextResponse.json(
        { exito: false, mensaje: 'Si el tipo es "INGRESO", la categoría debe ser "INGRESO".' },
        { status: 400 }
      );
    }
    if (tipo === 'GASTO' && categoria === 'INGRESO') {
      return NextResponse.json(
        { exito: false, mensaje: 'Si el tipo es "GASTO", la categoría no puede ser "INGRESO".' },
        { status: 400 }
      );
    }

    if (typeof monto !== 'number' || monto <= 0) {
      return NextResponse.json(
        { exito: false, mensaje: 'El campo "monto" debe ser un número mayor a cero.' },
        { status: 400 }
      );
    }

    // Sanitización obligatoria de privacidad para descripciones individuales
    const { descripcionSanitizada } = sanitizarDescripcion(descripcion || '');

    const nuevoMovimiento: NuevoMovimientoDTO = {
      id: id.trim(),
      fecha,
      tipo,
      categoria,
      subcategoria: (subcategoria as SubcategoriaMovimiento) || null,
      monto,
      descripcion: descripcionSanitizada,
    };

    const creado = await repositorioMovimientos.crear(nuevoMovimiento);

    return NextResponse.json(
      {
        exito: true,
        mensaje: 'Movimiento creado exitosamente.',
        movimiento: creado,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        exito: false,
        mensaje: 'Error al registrar el movimiento.',
        detalle: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/movimientos?id=XXX
 * Elimina un movimiento por su ID único.
 */
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { exito: false, mensaje: 'El parámetro "id" es requerido para eliminar un movimiento.' },
        { status: 400 }
      );
    }

    const eliminado = await repositorioMovimientos.eliminar(id);

    if (!eliminado) {
      return NextResponse.json(
        { exito: false, mensaje: `No se encontró ningún movimiento con el ID "${id}".` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      exito: true,
      mensaje: `Movimiento con ID "${id}" eliminado exitosamente.`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        exito: false,
        mensaje: 'Error al eliminar el movimiento.',
        detalle: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
