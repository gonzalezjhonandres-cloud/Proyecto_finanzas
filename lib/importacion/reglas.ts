/**
 * Diccionario oficial de reglas deterministas de clasificación por palabras clave.
 * Basado estrictamente en REGLAS_NEGOCIO.md (Sección 5.2, Etapa 3) y ESPECIFICACION.md.
 */

import { ReglaClasificacion } from './tipos';

/**
 * Función auxiliar para normalizar texto (minúsculas y remoción de acentos/tildes).
 */
export function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Reglas de clasificación fijas y ordenadas por especificidad.
 */
export const REGLAS_OFICIALES: ReglaClasificacion[] = [
  // 1. Ahorro e Inversión - Colchón (Fondo de Emergencia)
  {
    patron: 'fondo de emergencia',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'COLCHON',
    descripcionRegla: 'Reserva deliberada para contingencias',
  },
  {
    patron: 'colchon',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'COLCHON',
    descripcionRegla: 'Reserva deliberada para contingencias',
  },
  {
    patron: 'reserva emergencia',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'COLCHON',
    descripcionRegla: 'Reserva deliberada para contingencias',
  },

  // 2. Esenciales - Salud
  {
    patron: 'farmacia',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SALUD',
    descripcionRegla: 'Cuidados de salud indispensables',
  },
  {
    patron: 'drogueria',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SALUD',
    descripcionRegla: 'Medicamentos y farmacia',
  },
  {
    patron: 'medicamento',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SALUD',
    descripcionRegla: 'Medicamentos indispensables',
  },
  {
    patron: 'consulta medica',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SALUD',
    descripcionRegla: 'Atención médica esencial',
  },
  {
    patron: 'eps',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SALUD',
    descripcionRegla: 'Seguro y salud obligatoria',
  },
  {
    patron: 'prepagada',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SALUD',
    descripcionRegla: 'Medicina prepagada',
  },
  {
    patron: 'laboratorio',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SALUD',
    descripcionRegla: 'Exámenes clínicos indispensables',
  },
  {
    patron: 'odontolog',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SALUD',
    descripcionRegla: 'Salud oral y odontología',
  },

  // 3. Imprevistos
  {
    patron: 'urgencia',
    tipo: 'GASTO',
    categoria: 'IMPREVISTOS',
    subcategoria: null,
    descripcionRegla: 'Eventualidad urgente no programada',
  },
  {
    patron: 'grua',
    tipo: 'GASTO',
    categoria: 'IMPREVISTOS',
    subcategoria: null,
    descripcionRegla: 'Asistencia mecánica imprevista',
  },
  {
    patron: 'cerrajeria',
    tipo: 'GASTO',
    categoria: 'IMPREVISTOS',
    subcategoria: null,
    descripcionRegla: 'Cerrajería de urgencia',
  },
  {
    patron: 'plomeria urgente',
    tipo: 'GASTO',
    categoria: 'IMPREVISTOS',
    subcategoria: null,
    descripcionRegla: 'Fuga o daño de fontanería',
  },
  {
    patron: 'reparacion urgente',
    tipo: 'GASTO',
    categoria: 'IMPREVISTOS',
    subcategoria: null,
    descripcionRegla: 'Daño locativo urgente',
  },
  {
    patron: 'choque',
    tipo: 'GASTO',
    categoria: 'IMPREVISTOS',
    subcategoria: null,
    descripcionRegla: 'Accidente vehicular imprevisto',
  },

  // 4. Ingreso
  {
    patron: 'nomina',
    tipo: 'INGRESO',
    categoria: 'INGRESO',
    subcategoria: null,
    descripcionRegla: 'Remuneración laboral',
  },
  {
    patron: 'salario',
    tipo: 'INGRESO',
    categoria: 'INGRESO',
    subcategoria: null,
    descripcionRegla: 'Remuneración laboral',
  },
  {
    patron: 'sueldo',
    tipo: 'INGRESO',
    categoria: 'INGRESO',
    subcategoria: null,
    descripcionRegla: 'Remuneración laboral',
  },
  {
    patron: 'honorarios',
    tipo: 'INGRESO',
    categoria: 'INGRESO',
    subcategoria: null,
    descripcionRegla: 'Ingreso profesional o independiente',
  },
  {
    patron: 'pago quincena',
    tipo: 'INGRESO',
    categoria: 'INGRESO',
    subcategoria: null,
    descripcionRegla: 'Remuneración quincenal',
  },
  {
    patron: 'pension',
    tipo: 'INGRESO',
    categoria: 'INGRESO',
    subcategoria: null,
    descripcionRegla: 'Ingreso por pensión',
  },
  {
    patron: 'comision venta',
    tipo: 'INGRESO',
    categoria: 'INGRESO',
    subcategoria: null,
    descripcionRegla: 'Comisión comercial de ventas',
  },

  // 5. Esenciales - Vivienda
  {
    patron: 'arriendo',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'VIVIENDA',
    descripcionRegla: 'Costo de habitación indispensable',
  },
  {
    patron: 'alquiler',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'VIVIENDA',
    descripcionRegla: 'Costo de vivienda',
  },
  {
    patron: 'hipoteca',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'VIVIENDA',
    descripcionRegla: 'Crédito hipotecario de vivienda',
  },
  {
    patron: 'administracion edificio',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'VIVIENDA',
    descripcionRegla: 'Cuota de administración residencial',
  },
  {
    patron: 'canon',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'VIVIENDA',
    descripcionRegla: 'Canon de arrendamiento',
  },

  // 6. Esenciales - Mercado
  {
    patron: 'supermercado',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Alimentos e insumos básicos del hogar',
  },
  {
    patron: 'mercado',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Compras de víveres para el hogar',
  },
  {
    patron: 'carniceria',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Proteínas y alimentos',
  },
  {
    patron: 'panaderia',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Alimentos básicos',
  },
  {
    patron: 'fruver',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Frutas y verduras',
  },
  {
    patron: 'viveres',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Insumos básicos de consumo',
  },
  {
    patron: 'exito',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Supermercado y provisiones',
  },
  {
    patron: 'jumbo',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Supermercado y provisiones',
  },
  {
    patron: 'carulla',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Supermercado y provisiones',
  },
  {
    patron: 'd1',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Tienda de descuento / alimentos',
  },
  {
    patron: 'ara',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Tienda de descuento / alimentos',
  },
  {
    patron: 'olimpica',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'MERCADO',
    descripcionRegla: 'Supermercado y farmacia',
  },

  // 7. Esenciales - Transporte
  {
    patron: 'gasolina',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Combustible de movilidad',
  },
  {
    patron: 'combustible',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Combustible de movilidad',
  },
  {
    patron: 'metro',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Transporte público masivo',
  },
  {
    patron: 'transmilenio',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Transporte público masivo',
  },
  {
    patron: 'bus',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Transporte público colectivo',
  },
  {
    patron: 'peaje',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Peaje de transporte vial',
  },
  {
    patron: 'taxi',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Movilidad cotidiana',
  },
  {
    patron: 'uber',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Movilidad urbana por plataforma',
  },
  {
    patron: 'didi',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Movilidad urbana por plataforma',
  },
  {
    patron: 'pasajes',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'TRANSPORTE',
    descripcionRegla: 'Pasajes de transporte',
  },

  // 8. Esenciales - Servicios Públicos y Comunicaciones
  {
    patron: 'acueducto',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Servicio de agua potable',
  },
  {
    patron: 'energia',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Servicio de energía eléctrica',
  },
  {
    patron: 'agua',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Servicio de acueducto y alcantarillado',
  },
  {
    patron: 'luz',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Servicio eléctrico',
  },
  {
    patron: 'gas natural',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Servicio de gas domiciliario',
  },
  {
    patron: 'internet',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Conectividad a internet esencial',
  },
  {
    patron: 'telefonia',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Servicio telefónico y móvil',
  },
  {
    patron: 'claro',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Operador de servicios de telecomunicación',
  },
  {
    patron: 'tigo',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Operador de telecomunicación',
  },
  {
    patron: 'movistar',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Operador de telecomunicación',
  },
  {
    patron: 'epm',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Empresas públicas de servicios',
  },
  {
    patron: 'enel',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'SERVICIOS',
    descripcionRegla: 'Distribuidor de energía',
  },

  // 9. Esenciales - Deudas y Compromisos Financieros
  {
    patron: 'cuota credito',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'DEUDAS',
    descripcionRegla: 'Cuota de crédito bancario',
  },
  {
    patron: 'tarjeta credito',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'DEUDAS',
    descripcionRegla: 'Pago mínimo u obligatorio de tarjeta',
  },
  {
    patron: 'banco cuota',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'DEUDAS',
    descripcionRegla: 'Pago de obligación bancaria',
  },
  {
    patron: 'prestamo',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'DEUDAS',
    descripcionRegla: 'Amortización de préstamo',
  },
  {
    patron: 'libranza',
    tipo: 'GASTO',
    categoria: 'ESENCIALES',
    subcategoria: 'DEUDAS',
    descripcionRegla: 'Descuento por crédito de libranza',
  },

  // 10. Ahorro e Inversión - Metas e Inversión
  {
    patron: 'fiducia',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'METAS_INVERSION',
    descripcionRegla: 'Ahorro patrimonial o fiducia',
  },
  {
    patron: 'fondo inversion',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'METAS_INVERSION',
    descripcionRegla: 'Fondo de inversión colectiva',
  },
  {
    patron: 'cdt',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'METAS_INVERSION',
    descripcionRegla: 'Certificado de depósito a término',
  },
  {
    patron: 'ahorro vivienda',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'METAS_INVERSION',
    descripcionRegla: 'Ahorro programado para compra de vivienda',
  },
  {
    patron: 'acciones',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'METAS_INVERSION',
    descripcionRegla: 'Inversión en renta variable o acciones',
  },
  {
    patron: 'aportes voluntarias',
    tipo: 'GASTO',
    categoria: 'AHORRO_INVERSION',
    subcategoria: 'METAS_INVERSION',
    descripcionRegla: 'Aportes a pensión voluntaria o fondos',
  },

  // 11. Disfrute
  {
    patron: 'restaurante',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Salidas a comer y gastronomía de placer',
  },
  {
    patron: 'cafe',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Café y esparcimiento',
  },
  {
    patron: 'cafeteria',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Consumo social y merienda',
  },
  {
    patron: 'bar',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Ocio y vida nocturna',
  },
  {
    patron: 'cerveza',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Bebidas de esparcimiento',
  },
  {
    patron: 'domicilios',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Comida por entrega de gusto',
  },
  {
    patron: 'cine',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Entretenimiento cultural',
  },
  {
    patron: 'concierto',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Espectáculos en vivo',
  },
  {
    patron: 'spotify',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Streaming de música',
  },
  {
    patron: 'netflix',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Streaming de video',
  },
  {
    patron: 'hbo',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Streaming de video',
  },
  {
    patron: 'prime',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Suscripción de entretenimiento',
  },
  {
    patron: 'ropa',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Prendas no indispensables y gusto personal',
  },
  {
    patron: 'salida',
    tipo: 'GASTO',
    categoria: 'DISFRUTE',
    subcategoria: null,
    descripcionRegla: 'Paseos y actividades recreativas',
  },
];
