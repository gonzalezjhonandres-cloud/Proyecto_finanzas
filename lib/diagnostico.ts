/**
 * Motor de Diagnóstico Financiero: Finanzas Claras
 * Implementa la regla 50/30/20 y la métrica de resiliencia de Meses de Cobertura del Colchón.
 * Basado estrictamente en REGLAS_NEGOCIO.md y ESPECIFICACION.md.
 */

import { EntidadMovimiento } from './importacion/tipos';

export type EstadoDiagnostico =
  | 'PENDIENTE'
  | 'ALERTA_DEFICIT'
  | 'DESBALANCE_GASTOS'
  | 'SALUDABLE_EQUILIBRADO';

export type EscalaColchon =
  | 'SIN_ESENCIALES'
  | 'EN_CEROS'
  | 'CONSTRUCCION_INICIAL'
  | 'PROTECCION_BASICA'
  | 'ALTA_SOLIDEZ';

export interface ParametrosDiagnostico {
  movimientos: EntidadMovimiento[];
  colchonAcumuladoHistorico?: number;
}

export interface MetricaColchon {
  montoAcumulado: number;
  mesesCobertura: number | null;
  escala: EscalaColchon;
  comunicacion: {
    titulo: string;
    mensaje: string;
  };
}

export interface ResultadoDiagnostico {
  estado: EstadoDiagnostico;
  totales: {
    ingresos: number;
    gastos: number;
    esenciales: number;
    disfrute: number;
    ahorroInversion: number;
    ahorroColchonMes: number;
    ahorroMetasMes: number;
    imprevistos: number;
    saldoLibre: number;
  };
  porcentajes: {
    esenciales: number | null;
    disfrute: number | null;
    ahorroInversion: number | null;
    imprevistos: number | null;
  };
  banderas: {
    alertaDeficit: boolean;
    desbalanceEsenciales: boolean;
    desbalanceDisfrute: boolean;
    desbalanceAhorro: boolean;
    tieneImprevistos: boolean;
  };
  comunicacion: {
    titulo: string;
    mensajePrincipal: string;
    observaciones: string[];
  };
  colchon: MetricaColchon;
  avisoLegal: string;
}

export const AVISO_LEGAL_OBLIGATORIO =
  'Orientación general, no asesoría financiera. Las decisiones son tuyas.';

function redondear2Dec(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

function formatearMoneda(monto: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(monto);
}

/**
 * Calcula la métrica empática del Colchón (Fondo de Emergencia).
 */
function evaluarColchon(montoAcumulado: number, gastosEsenciales: number): MetricaColchon {
  if (gastosEsenciales <= 0) {
    return {
      montoAcumulado,
      mesesCobertura: null,
      escala: 'SIN_ESENCIALES',
      comunicacion: {
        titulo: 'Registro de gastos esenciales requerido',
        mensaje:
          'Para estimar tus meses de cobertura, es necesario registrar tus gastos esenciales del mes.',
      },
    };
  }

  const meses = redondear2Dec(montoAcumulado / gastosEsenciales);

  if (montoAcumulado <= 0 || meses === 0) {
    return {
      montoAcumulado: 0,
      mesesCobertura: 0,
      escala: 'EN_CEROS',
      comunicacion: {
        titulo: 'Tu colchón de tranquilidad empieza hoy',
        mensaje:
          'Actualmente no cuentas con un fondo de reserva registrado frente a tus gastos esenciales. Construir un colchón toma tiempo y constancia, y todos empezamos desde cero. No te preocupes por la cifra: reservar incluso una pequeña fracción de tu próximo ingreso será el primer gran paso hacia tu tranquilidad financiera.',
      },
    };
  }

  if (meses < 1) {
    return {
      montoAcumulado,
      mesesCobertura: meses,
      escala: 'CONSTRUCCION_INICIAL',
      comunicacion: {
        titulo: 'Paso a paso: construyendo tu primer mes de respaldo',
        mensaje: `Tu colchón acumulado cubre aproximadamente ${meses} meses de tus gastos esenciales. ¡Ya diste el paso más difícil, que es comenzar! Cada aporte que sumes aquí te aleja de la necesidad de endeudarte cuando ocurra un imprevisto.`,
      },
    };
  }

  if (meses < 3) {
    return {
      montoAcumulado,
      mesesCobertura: meses,
      escala: 'PROTECCION_BASICA',
      comunicacion: {
        titulo: '¡Cuentas con un respaldo financiero valioso!',
        mensaje: `Tu reserva actual cubre ${meses} meses de tus gastos esenciales. Este fondo te brinda una red de seguridad sólida frente a eventualidades comunes o retrasos temporales de ingresos. Si tus circunstancias lo permiten, una meta sugerida es seguir ampliándolo hacia los 3 a 6 meses.`,
      },
    };
  }

  return {
    montoAcumulado,
    mesesCobertura: meses,
    escala: 'ALTA_SOLIDEZ',
    comunicacion: {
      titulo: 'Excelente nivel de resiliencia financiera',
      mensaje: `Tu colchón cubre ${meses} meses de tus gastos esenciales. Este es un nivel de protección muy sólido que te permite afrontar contingencias mayores con calma e independencia. Con esta base asegurada, puedes explorar con mayor confianza tus metas de inversión y proyectos a largo plazo.`,
    },
  };
}

/**
 * Calcula el diagnóstico de salud financiera según la regla 50/30/20 y la métrica de cobertura.
 */
export function calcularDiagnostico(params: ParametrosDiagnostico): ResultadoDiagnostico {
  const { movimientos, colchonAcumuladoHistorico = 0 } = params;

  let totalIngresos = 0;
  let totalEsenciales = 0;
  let totalDisfrute = 0;
  let totalAhorroColchon = 0;
  let totalAhorroMetas = 0;
  let totalImprevistos = 0;

  for (const mov of movimientos) {
    if (mov.tipo === 'INGRESO') {
      totalIngresos += mov.monto;
    } else {
      switch (mov.categoria) {
        case 'ESENCIALES':
          totalEsenciales += mov.monto;
          break;
        case 'DISFRUTE':
          totalDisfrute += mov.monto;
          break;
        case 'AHORRO_INVERSION':
          if (mov.subcategoria === 'COLCHON') {
            totalAhorroColchon += mov.monto;
          } else {
            totalAhorroMetas += mov.monto;
          }
          break;
        case 'IMPREVISTOS':
          totalImprevistos += mov.monto;
          break;
      }
    }
  }

  const totalAhorro = redondear2Dec(totalAhorroColchon + totalAhorroMetas);
  const totalGastos = redondear2Dec(
    totalEsenciales + totalDisfrute + totalAhorro + totalImprevistos
  );
  totalIngresos = redondear2Dec(totalIngresos);
  totalEsenciales = redondear2Dec(totalEsenciales);
  totalDisfrute = redondear2Dec(totalDisfrute);
  totalImprevistos = redondear2Dec(totalImprevistos);

  const saldoLibre = redondear2Dec(totalIngresos - totalGastos);

  // Colchón total = acumulado previo + ahorro en colchón de este mes
  const colchonTotal = redondear2Dec(colchonAcumuladoHistorico + totalAhorroColchon);
  const metricaColchon = evaluarColchon(colchonTotal, totalEsenciales);

  // 1. Condición PENDIENTE: Total Ingresos = 0
  if (totalIngresos === 0) {
    return {
      estado: 'PENDIENTE',
      totales: {
        ingresos: 0,
        gastos: totalGastos,
        esenciales: totalEsenciales,
        disfrute: totalDisfrute,
        ahorroInversion: totalAhorro,
        ahorroColchonMes: totalAhorroColchon,
        ahorroMetasMes: totalAhorroMetas,
        imprevistos: totalImprevistos,
        saldoLibre,
      },
      porcentajes: {
        esenciales: null,
        disfrute: null,
        ahorroInversion: null,
        imprevistos: null,
      },
      banderas: {
        alertaDeficit: saldoLibre < 0,
        desbalanceEsenciales: false,
        desbalanceDisfrute: false,
        desbalanceAhorro: false,
        tieneImprevistos: totalImprevistos > 0,
      },
      comunicacion: {
        titulo: 'Diagnóstico en espera de ingresos',
        mensajePrincipal:
          'Aún no has registrado ingresos para este mes. Para calcular cómo se distribuyen tus gastos y brindarte un diagnóstico claro, necesitamos que registres al menos un ingreso. Si tus ingresos son variables o los recibes al final del mes, ¡no te preocupes! El diagnóstico se actualizará automáticamente tan pronto agregues tu primer ingreso.',
        observaciones: [],
      },
      colchon: metricaColchon,
      avisoLegal: AVISO_LEGAL_OBLIGATORIO,
    };
  }

  // Cálculos porcentuales sobre ingresos
  const pctEsenciales = redondear2Dec((totalEsenciales / totalIngresos) * 100);
  const pctDisfrute = redondear2Dec((totalDisfrute / totalIngresos) * 100);
  const pctAhorro = redondear2Dec((totalAhorro / totalIngresos) * 100);
  const pctImprevistos = redondear2Dec((totalImprevistos / totalIngresos) * 100);

  const tieneAlertaDeficit = saldoLibre < 0;
  const desbalanceEsenciales = pctEsenciales > 50;
  const desbalanceDisfrute = pctDisfrute > 30;
  const desbalanceAhorro = pctAhorro < 20;
  const tieneImprevistos = totalImprevistos > 0;

  let estado: EstadoDiagnostico;
  let titulo = '';
  let mensajePrincipal = '';
  const observaciones: string[] = [];

  if (tieneAlertaDeficit) {
    estado = 'ALERTA_DEFICIT';
    titulo = 'Alerta: Tus gastos superan tus ingresos este mes';
    mensajePrincipal = `Este mes has gastado más de lo que ingresó por una diferencia de ${formatearMoneda(Math.abs(saldoLibre))}. Esto significa que estás recurriendo a ahorros de meses anteriores o utilizando crédito para cubrir la diferencia. Te sugerimos revisar con prioridad tus gastos de disfrute y verificar si se presentaron imprevistos atípicos antes de comprometer más recursos.`;
  } else if (desbalanceEsenciales || desbalanceDisfrute || desbalanceAhorro) {
    estado = 'DESBALANCE_GASTOS';

    if (desbalanceEsenciales) {
      titulo = 'Tus gastos esenciales concentran gran parte de tu ingreso';
      mensajePrincipal = `Tus gastos básicos y compromisos representan el ${pctEsenciales}% de tus ingresos (la guía referencial sugiere hasta el 50 %). En muchos hogares, los costos de arriendo, comida y servicios superan esta meta por factores del entorno o deudas adquiridas. No te desanimes: mantener el control diario te ayuda a evitar sobrecostos y buscar márgenes poco a poco.`;
    } else if (desbalanceDisfrute) {
      titulo = 'Oportunidad de ajuste en gastos de disfrute';
      mensajePrincipal = `El ocio y el bienestar son fundamentales, pero este mes el disfrute representa el ${pctDisfrute}% de tus ingresos (la guía sugiere un tope de 30 %). Aquí tienes una gran oportunidad: recortar pequeñas compras impulsivas o salidas este mes te permitirá liberar dinero para imprevistos o ahorro personal.`;
    } else {
      titulo = 'Espacio para impulsar tu ahorro';
      mensajePrincipal = `Has destinado el ${pctAhorro}% de tus ingresos a ahorro e inversión este mes (la meta sugerida es del 20 %). Todo monto ahorrado, por pequeño que parezca, construye tu colchón de tranquilidad. Recuerda aplicar la regla de "págate primero": reserva un valor fijo al recibir tus ingresos antes de empezar a gastar.`;
    }
  } else {
    estado = 'SALUDABLE_EQUILIBRADO';
    titulo = '¡Excelente balance financiero este mes!';
    mensajePrincipal =
      'Tus finanzas de este mes cumplen con una distribución balanceada: mantuviste tus esenciales dentro del 50 %, disfrutaste de tus logros sin exceder el 30 % y fortaleciste tu futuro con al menos el 20 % en ahorro e inversión. ¡Sigue con este hábito constante!';
  }

  if (tieneImprevistos) {
    observaciones.push(
      `Se registraron imprevistos por ${formatearMoneda(totalImprevistos)} (${pctImprevistos}% del ingreso). Los imprevistos son hechos sobrevenidos inevitables que afectan el saldo libre sin reflejar un patrón de gasto habitual.`
    );
  }

  return {
    estado,
    totales: {
      ingresos: totalIngresos,
      gastos: totalGastos,
      esenciales: totalEsenciales,
      disfrute: totalDisfrute,
      ahorroInversion: totalAhorro,
      ahorroColchonMes: totalAhorroColchon,
      ahorroMetasMes: totalAhorroMetas,
      imprevistos: totalImprevistos,
      saldoLibre,
    },
    porcentajes: {
      esenciales: pctEsenciales,
      disfrute: pctDisfrute,
      ahorroInversion: pctAhorro,
      imprevistos: pctImprevistos,
    },
    banderas: {
      alertaDeficit: tieneAlertaDeficit,
      desbalanceEsenciales,
      desbalanceDisfrute,
      desbalanceAhorro,
      tieneImprevistos,
    },
    comunicacion: {
      titulo,
      mensajePrincipal,
      observaciones,
    },
    colchon: metricaColchon,
    avisoLegal: AVISO_LEGAL_OBLIGATORIO,
  };
}
