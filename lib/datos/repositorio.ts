/**
 * Capa de Acceso a Datos Desacoplada (Data Access Layer - DAL)
 * Modo Local de Demostración (Etapa 1).
 * Implementación en memoria para pruebas y demostración sin Supabase ni login.
 */

import { EntidadMovimiento, NuevoMovimientoDTO } from '../importacion/tipos';

/**
 * Contrato de la interfaz abstracta del repositorio de movimientos.
 * Permite cambiar la implementación a Supabase en la Etapa 2 sin tocar el resto del sistema.
 */
export interface RepositorioMovimientos {
  /**
   * Obtiene todos los movimientos registrados para un mes (1 a 12) y año (YYYY) dados.
   */
  obtenerPorPeriodo(mes: number, anio: number): Promise<EntidadMovimiento[]>;

  /**
   * Obtiene todos los movimientos guardados en el repositorio.
   */
  obtenerTodos(): Promise<EntidadMovimiento[]>;

  /**
   * Guarda un lote completo de movimientos verificados.
   */
  guardarLote(movimientos: NuevoMovimientoDTO[]): Promise<EntidadMovimiento[]>;

  /**
   * Registra un movimiento individual.
   */
  crear(movimiento: NuevoMovimientoDTO): Promise<EntidadMovimiento>;

  /**
   * Elimina un movimiento por su ID único.
   */
  eliminar(id: string): Promise<boolean>;

  /**
   * Calcula el acumulado histórico del Colchón (subcategoría COLCHON) hasta una fecha opcional.
   */
  obtenerHistoricoColchon(fechaCorte?: string): Promise<number>;

  /**
   * Restablece el repositorio a su estado inicial con datos ficticios.
   */
  reiniciarConDatosFicticios(): Promise<void>;
}

/**
 * Datos ficticios iniciales para demostración y pruebas en modo local.
 * En estricto apego a AGENTS.md, no contienen datos personales prohibidos.
 */
const DATOS_FICTICIOS_INICIALES: EntidadMovimiento[] = [
  {
    id: 'DEMO-001',
    fecha: '2026-11-01',
    tipo: 'INGRESO',
    categoria: 'INGRESO',
    subcategoria: null,
    monto: 3800000,
    descripcion: 'Pago quincena nómina principal',
    createdAt: '2026-11-01T08:00:00Z',
    updatedAt: '2026-11-01T08:00:00Z',
  },
  {
    id: 'DEMO-002',
    fecha: '2026-11-03',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'VIVIENDA',
    monto: 1250000,
    descripcion: 'Canon de arriendo mensual apartamento',
    createdAt: '2026-11-03T10:00:00Z',
    updatedAt: '2026-11-03T10:00:00Z',
  },
  {
    id: 'DEMO-003',
    fecha: '2026-11-05',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    monto: 480000,
    descripcion: 'Supermercado compra quincenal víveres',
    createdAt: '2026-11-05T15:30:00Z',
    updatedAt: '2026-11-05T15:30:00Z',
  },
  {
    id: 'DEMO-004',
    fecha: '2026-11-08',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    monto: 210000,
    descripcion: 'Pago servicios acueducto agua y energía luz',
    createdAt: '2026-11-08T11:00:00Z',
    updatedAt: '2026-11-08T11:00:00Z',
  },
  {
    id: 'DEMO-005',
    fecha: '2026-11-10',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'COLCHON',
    monto: 400000,
    descripcion: 'Aporte a fondo de emergencia tranquilidad',
    createdAt: '2026-11-10T09:00:00Z',
    updatedAt: '2026-11-10T09:00:00Z',
  },
  {
    id: 'DEMO-006',
    fecha: '2026-11-12',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    monto: 110000,
    descripcion: 'Recarga tarjeta metro y pasajes bus',
    createdAt: '2026-11-12T07:30:00Z',
    updatedAt: '2026-11-12T07:30:00Z',
  },
  {
    id: 'DEMO-007',
    fecha: '2026-11-15',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    monto: 160000,
    descripcion: 'Restaurante cena fin de semana y cine',
    createdAt: '2026-11-15T21:00:00Z',
    updatedAt: '2026-11-15T21:00:00Z',
  },
];

/**
 * Implementación local en memoria del repositorio de movimientos.
 */
export class RepositorioLocal implements RepositorioMovimientos {
  private movimientos: Map<string, EntidadMovimiento> = new Map();

  constructor(inicializarConDatos = true) {
    if (inicializarConDatos) {
      for (const mov of DATOS_FICTICIOS_INICIALES) {
        this.movimientos.set(mov.id, { ...mov });
      }
    }
  }

  async obtenerPorPeriodo(mes: number, anio: number): Promise<EntidadMovimiento[]> {
    const mesStr = mes.toString().padStart(2, '0');
    const anioStr = anio.toString();
    const prefijo = `${anioStr}-${mesStr}`;

    const filtrados: EntidadMovimiento[] = [];
    for (const mov of this.movimientos.values()) {
      if (mov.fecha.startsWith(prefijo)) {
        filtrados.push({ ...mov });
      }
    }

    // Ordenar cronológicamente descendente
    return filtrados.sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  async obtenerTodos(): Promise<EntidadMovimiento[]> {
    const todos = Array.from(this.movimientos.values()).map((m) => ({ ...m }));
    return todos.sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  async guardarLote(lote: NuevoMovimientoDTO[]): Promise<EntidadMovimiento[]> {
    const fechaHoraActual = new Date().toISOString();
    const guardados: EntidadMovimiento[] = [];

    for (const item of lote) {
      const entidad: EntidadMovimiento = {
        ...item,
        createdAt: fechaHoraActual,
        updatedAt: fechaHoraActual,
      };
      this.movimientos.set(entidad.id, entidad);
      guardados.push({ ...entidad });
    }

    return guardados;
  }

  async crear(movimiento: NuevoMovimientoDTO): Promise<EntidadMovimiento> {
    const fechaHoraActual = new Date().toISOString();
    const entidad: EntidadMovimiento = {
      ...movimiento,
      createdAt: fechaHoraActual,
      updatedAt: fechaHoraActual,
    };
    this.movimientos.set(entidad.id, entidad);
    return { ...entidad };
  }

  async eliminar(id: string): Promise<boolean> {
    return this.movimientos.delete(id);
  }

  async obtenerHistoricoColchon(fechaCorte?: string): Promise<number> {
    let acumulado = 0;
    for (const mov of this.movimientos.values()) {
      if (mov.categoria === 'AHORRO_INVERSION' && mov.subcategoria === 'COLCHON') {
        if (!fechaCorte || mov.fecha <= fechaCorte) {
          acumulado += mov.monto;
        }
      }
    }
    return Math.round((acumulado + Number.EPSILON) * 100) / 100;
  }

  async reiniciarConDatosFicticios(): Promise<void> {
    this.movimientos.clear();
    for (const mov of DATOS_FICTICIOS_INICIALES) {
      this.movimientos.set(mov.id, { ...mov });
    }
  }
}

// Instancia singleton para compartir estado en la aplicación en modo local
export const repositorioMovimientos: RepositorioMovimientos = new RepositorioLocal();
