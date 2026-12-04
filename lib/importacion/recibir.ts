/**
 * Etapa 1: RECIBIR
 * Parsea el texto en bruto delimitado por punto y coma (;) y normaliza
 * cada línea a la estructura MovimientoCrudo, registrando los metadatos declarados.
 * Función pura sin efectos secundarios.
 */

import { MetadatosDeclarados, MovimientoCrudo, TipoMovimiento } from './tipos';

export interface ResultadoRecibir {
  movimientos: MovimientoCrudo[];
  declarados: MetadatosDeclarados;
  erroresSintacticos: string[];
}

/**
 * Normaliza una cadena de fecha a formato YYYY-MM-DD.
 * Admite formatos habituales como YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY.
 */
function normalizarFecha(fechaStr: string): string {
  const limpia = fechaStr.trim();
  // Si ya viene en formato YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpia)) {
    return limpia;
  }
  // Si viene en formato DD/MM/YYYY o DD-MM-YYYY
  const partes = limpia.split(/[/.-]/);
  if (partes.length === 3) {
    if (partes[0].length === 2 && partes[2].length === 4) {
      const [dia, mes, anio] = partes;
      return `${anio}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
    if (partes[0].length === 4 && partes[2].length === 2) {
      const [anio, mes, dia] = partes;
      return `${anio}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
  }
  return limpia;
}

/**
 * Limpia y extrae el valor numérico absoluto y el tipo sugerido según el signo.
 */
function parsearMonto(valorStr: string): { monto: number; tipoSugerido?: TipoMovimiento } | null {
  const limpia = valorStr.trim();
  if (!limpia) return null;

  let tipoSugerido: TipoMovimiento | undefined = undefined;
  if (limpia.startsWith('+')) {
    tipoSugerido = 'INGRESO';
  } else if (limpia.startsWith('-')) {
    tipoSugerido = 'GASTO';
  }

  // Eliminar signos, moneda y espacios
  let numLimpio = limpia.replace(/[$€\s+]/g, '');

  // Manejo de separadores decimales y miles (ej: 1.500.000,50 o 1,500,000.50 o 1500000)
  const tieneComa = numLimpio.includes(',');
  const tienePunto = numLimpio.includes('.');

  if (tieneComa && tienePunto) {
    if (numLimpio.lastIndexOf(',') > numLimpio.lastIndexOf('.')) {
      // Formato europeo/latino: 1.500,00 -> eliminar puntos, cambiar coma por punto
      numLimpio = numLimpio.replace(/\./g, '').replace(',', '.');
    } else {
      // Formato anglosajón: 1,500.00 -> eliminar comas
      numLimpio = numLimpio.replace(/,/g, '');
    }
  } else if (tieneComa && !tienePunto) {
    // Podría ser decimal (150,50) o miles (1,500,000)
    const partes = numLimpio.split(',');
    if (partes.length === 2 && partes[1].length <= 2) {
      numLimpio = numLimpio.replace(',', '.');
    } else {
      numLimpio = numLimpio.replace(/,/g, '');
    }
  } else if (!tieneComa && tienePunto) {
    // Si tiene varios puntos (1.500.000), son separadores de miles
    const partes = numLimpio.split('.');
    if (partes.length > 2) {
      numLimpio = numLimpio.replace(/\./g, '');
    } else if (partes.length === 2 && partes[1].length === 3) {
      // Ej: 150.000 (sin decimales)
      numLimpio = numLimpio.replace(/\./g, '');
    }
  }

  const montoAbsoluto = Math.abs(parseFloat(numLimpio));
  if (isNaN(montoAbsoluto) || montoAbsoluto <= 0) {
    return null;
  }

  return { monto: montoAbsoluto, tipoSugerido };
}

/**
 * Parsea el texto sin procesar y normaliza las transacciones a MovimientoCrudo.
 *
 * @param rawText Cadena de texto pegada por el usuario (multilínea con separador ;)
 * @param declarados Parámetros de control declarados del extracto
 * @returns Lote estructurado preliminar y errores sintácticos detectados
 */
export function recibir(rawText: string, declarados: MetadatosDeclarados): ResultadoRecibir {
  const movimientos: MovimientoCrudo[] = [];
  const erroresSintacticos: string[] = [];

  if (!rawText || typeof rawText !== 'string') {
    return { movimientos, declarados, erroresSintacticos };
  }

  const lineas = rawText.split(/\r?\n/);

  for (let i = 0; i < lineas.length; i++) {
    const numeroLinea = i + 1;
    const linea = lineas[i].trim();

    // Ignorar líneas vacías
    if (!linea) continue;

    // Se divide por el delimitador oficial punto y coma
    const campos = linea.split(';');

    if (campos.length !== 4) {
      erroresSintacticos.push(
        `Línea ${numeroLinea}: Formato incorrecto. Se esperan 4 campos separados por punto y coma (ID; fecha; descripción; valor), pero se encontraron ${campos.length}. Contenido: "${linea}"`
      );
      continue;
    }

    const [idRaw, fechaRaw, descripcionRaw, valorRaw] = campos.map((c) => c.trim());

    if (!idRaw) {
      erroresSintacticos.push(`Línea ${numeroLinea}: El identificador (ID) no puede estar vacío.`);
      continue;
    }

    const fechaNormalizada = normalizarFecha(fechaRaw);
    if (!fechaNormalizada) {
      erroresSintacticos.push(`Línea ${numeroLinea}: La fecha no es válida ("${fechaRaw}").`);
      continue;
    }

    const resultadoMonto = parsearMonto(valorRaw);
    if (!resultadoMonto) {
      erroresSintacticos.push(
        `Línea ${numeroLinea}: El valor monetario ("${valorRaw}") no es un número válido mayor a 0.`
      );
      continue;
    }

    movimientos.push({
      id: idRaw,
      fecha: fechaNormalizada,
      descripcion: descripcionRaw,
      monto: resultadoMonto.monto,
      tipoSugerido: resultadoMonto.tipoSugerido,
    });
  }

  return {
    movimientos,
    declarados,
    erroresSintacticos,
  };
}

// Alias para compatibilidad técnica con ESPECIFICACION.md
export const recibirMovimientos = recibir;
