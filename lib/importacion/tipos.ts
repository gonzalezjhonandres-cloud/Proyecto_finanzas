/**
 * Tipos e interfaces de dominio para la importación y procesamiento de movimientos.
 * Finanzas Claras - Modo Local de Demostración
 */

export type TipoMovimiento = 'INGRESO' | 'GASTO';

export type CategoriaMovimiento =
  | 'INGRESO'
  | 'ESENCIALES'
  | 'AHORRO_INVERSION'
  | 'DISFRUTE'
  | 'IMPREVISTOS';

export type SubcategoriaMovimiento =
  | 'COLCHON'
  | 'METAS_INVERSION'
  | 'SALUD'
  | 'VIVIENDA'
  | 'MERCADO'
  | 'TRANSPORTE'
  | 'SERVICIOS'
  | 'DEUDAS';

export type CategoriaOEstado = CategoriaMovimiento | 'PENDIENTE';

export type EstadoFilaClasificacion = 'CLASIFICADO' | 'PENDIENTE';

/**
 * Datos de control declarados por el usuario según su extracto bancario.
 */
export interface MetadatosDeclarados {
  cantidadMovimientos: number; // Conteo de transacciones según extracto
  totalIngresos: number;      // Total monetario de ingresos declarado
  totalGastos: number;        // Total monetario de gastos declarado
}

// Alias para compatibilidad con ESPECIFICACION.md
export type ControlDeclarado = MetadatosDeclarados;

/**
 * Movimiento en crudo tras la etapa 1 (RECIBIR).
 */
export interface MovimientoCrudo {
  id: string;
  fecha: string;        // Formato YYYY-MM-DD
  descripcion: string;
  monto: number;        // Siempre número positivo (> 0)
  tipoSugerido?: TipoMovimiento; // Inferido opcionalmente por signo (+ / -)
}

/**
 * Movimiento tras la etapa 2 (REDUCIR DATOS / Sanitización de privacidad).
 */
export interface MovimientoReducido extends MovimientoCrudo {
  descripcionOriginal: string;
  contieneMascara: boolean;
}

// Alias para compatibilidad
export type MovimientoSanitizado = MovimientoReducido;

/**
 * Regla de clasificación basada en palabras clave fijas.
 */
export interface ReglaClasificacion {
  patron: string; // Palabra o frase clave en minúsculas y sin acentos
  tipo: TipoMovimiento;
  categoria: CategoriaMovimiento;
  subcategoria?: SubcategoriaMovimiento | null;
  descripcionRegla?: string;
}

/**
 * Movimiento tras la etapa 3 (CLASIFICAR).
 */
export interface MovimientoClasificado extends MovimientoReducido {
  tipo: TipoMovimiento;
  categoria: CategoriaOEstado;
  subcategoria: SubcategoriaMovimiento | null;
  palabraDetonante: string | null;
  estadoClasificacion: EstadoFilaClasificacion;
}

/**
 * Detalle individual de un control de integridad.
 */
export interface EstadoControl {
  conforme: boolean;     // true = Verde, false = Rojo
  declarado: number;
  calculado: number;
  diferencia: number;
  mensaje: string;
  detalles?: string[];   // Lista de IDs duplicados o notas complementarias
}

/**
 * Resultado global de la etapa 4 (VERIFICAR).
 */
export interface ResultadoVerificacion {
  controlesConformes: boolean; // true si todos los 4 controles están en Verde
  controlA: EstadoControl;    // Cantidad de registros vs declarada
  controlB: EstadoControl;    // Unicidad de identificadores
  controlC: EstadoControl;    // Conteo de IDs únicos vs cantidad declarada
  controlD_Ingresos: EstadoControl; // Balance de suma de ingresos
  controlD_Gastos: EstadoControl;   // Balance de suma de gastos
}

/**
 * Agrupación de montos por categoría y subcategoría para la etapa 5 (RESUMIR).
 */
export interface ResumenCategoria {
  categoria: CategoriaMovimiento;
  subcategoria: SubcategoriaMovimiento | null;
  nombreVisible: string;
  total: number;
  porcentajeSobreIngresos: number | null;
  idsAsociados: string[];
}

/**
 * Resumen consolidado del lote de movimientos importados.
 */
export interface ResumenImportacion {
  totalIngresos: number;
  totalGastos: number;
  saldoNeto: number;
  categorias: ResumenCategoria[];
}

/**
 * Entidad final persistible en la base de datos o almacenamiento local.
 */
export interface EntidadMovimiento {
  id: string;
  fecha: string;
  tipo: TipoMovimiento;
  categoria: CategoriaMovimiento;
  subcategoria: SubcategoriaMovimiento | null;
  monto: number;
  descripcion: string;
  createdAt?: string;
  updatedAt?: string;
}

export type NuevoMovimientoDTO = Omit<EntidadMovimiento, 'createdAt' | 'updatedAt'>;
