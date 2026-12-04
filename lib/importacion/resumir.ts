/**
 * Etapa 5: RESUMIR
 * Genera la consolidación agregada de montos por categoría y subcategoría,
 * vinculando de manera transparente cada cifra con la lista exacta de IDs asociados.
 * Función pura sin efectos secundarios.
 */

import {
  CategoriaMovimiento,
  MovimientoClasificado,
  ResumenCategoria,
  ResumenImportacion,
  SubcategoriaMovimiento,
} from './tipos';

/**
 * Mapeo de nombres legibles para categorías y subcategorías.
 */
function obtenerNombreVisible(
  categoria: CategoriaMovimiento | 'PENDIENTE',
  subcategoria: SubcategoriaMovimiento | null
): string {
  if (categoria === 'PENDIENTE') {
    return 'Pendiente de Clasificar';
  }

  const nombresCategorias: Record<CategoriaMovimiento, string> = {
    INGRESO: 'Ingresos',
    ESENCIALES: 'Esenciales',
    AHORRO_INVERSION: 'Ahorro e Inversión',
    DISFRUTE: 'Disfrute',
    IMPREVISTOS: 'Imprevistos',
  };

  const nombresSubcategorias: Record<SubcategoriaMovimiento, string> = {
    COLCHON: 'Colchón (Fondo de Emergencia)',
    METAS_INVERSION: 'Metas e Inversión',
    SALUD: 'Salud',
    VIVIENDA: 'Vivienda',
    MERCADO: 'Mercado',
    TRANSPORTE: 'Transporte',
    SERVICIOS: 'Servicios Públicos',
    DEUDAS: 'Deudas y Créditos',
  };

  if (subcategoria && nombresSubcategorias[subcategoria]) {
    return `${nombresCategorias[categoria]} - ${nombresSubcategorias[subcategoria]}`;
  }

  return nombresCategorias[categoria];
}

/**
 * Resume los movimientos agrupándolos por categoría y subcategoría con trazabilidad de IDs.
 *
 * @param movimientos Lote de movimientos clasificados
 * @returns Resumen estructurado con totales, porcentajes y lista de IDs de origen
 */
export function resumir(movimientos: MovimientoClasificado[]): ResumenImportacion {
  let totalIngresos = 0;
  let totalGastos = 0;

  // Mapa para acumular por clave compuesta (categoria + subcategoria)
  const mapaGrupos = new Map<
    string,
    {
      categoria: CategoriaMovimiento;
      subcategoria: SubcategoriaMovimiento | null;
      nombreVisible: string;
      total: number;
      idsAsociados: string[];
    }
  >();

  for (const mov of movimientos) {
    if (mov.tipo === 'INGRESO') {
      totalIngresos += mov.monto;
    } else {
      totalGastos += mov.monto;
    }

    // Si está pendiente, tratamos la clave como 'PENDIENTE'
    const cat = mov.categoria === 'PENDIENTE' ? ('PENDIENTE' as unknown as CategoriaMovimiento) : mov.categoria;
    const subcat = mov.subcategoria;
    const clave = `${cat}_${subcat ?? 'NINGUNA'}`;

    if (!mapaGrupos.has(clave)) {
      mapaGrupos.set(clave, {
        categoria: cat,
        subcategoria: subcat,
        nombreVisible: obtenerNombreVisible(mov.categoria, subcat),
        total: 0,
        idsAsociados: [],
      });
    }

    const grupo = mapaGrupos.get(clave)!;
    grupo.total = Math.round((grupo.total + mov.monto + Number.EPSILON) * 100) / 100;
    grupo.idsAsociados.push(mov.id);
  }

  totalIngresos = Math.round((totalIngresos + Number.EPSILON) * 100) / 100;
  totalGastos = Math.round((totalGastos + Number.EPSILON) * 100) / 100;
  const saldoNeto = Math.round((totalIngresos - totalGastos + Number.EPSILON) * 100) / 100;

  const categorias: ResumenCategoria[] = Array.from(mapaGrupos.values()).map((grupo) => {
    let porcentajeSobreIngresos: number | null = null;
    if (totalIngresos > 0 && grupo.categoria !== 'INGRESO') {
      porcentajeSobreIngresos = Math.round(((grupo.total / totalIngresos) * 100 + Number.EPSILON) * 100) / 100;
    }

    return {
      categoria: grupo.categoria,
      subcategoria: grupo.subcategoria,
      nombreVisible: grupo.nombreVisible,
      total: grupo.total,
      porcentajeSobreIngresos,
      idsAsociados: grupo.idsAsociados,
    };
  });

  return {
    totalIngresos,
    totalGastos,
    saldoNeto,
    categorias,
  };
}

// Alias para compatibilidad técnica con ESPECIFICACION.md
export const resumirMovimientos = resumir;
