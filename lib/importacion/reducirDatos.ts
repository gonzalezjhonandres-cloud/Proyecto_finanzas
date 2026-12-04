/**
 * Etapa 2: REDUCIR DATOS (Privacidad y Sanitización)
 * Escanea el campo descripción de cada movimiento y reemplaza toda secuencia continua
 * de 6 o más dígitos numéricos por '***' para proteger números de cuentas bancarias,
 * tarjetas de crédito/débito o números de identificación (cédulas).
 * Función pura sin efectos secundarios.
 */

import { MovimientoCrudo, MovimientoReducido } from './tipos';

/**
 * Expresión regular que detecta cualquier secuencia continua de 6 o más dígitos numéricos.
 */
const PATRON_NUMEROS_SENSIBLES = /\d{6,}/g;

/**
 * Sanitiza una descripción individual sustituyendo números de 6 o más dígitos por '***'.
 */
export function sanitizarDescripcion(descripcion: string): {
  descripcionSanitizada: string;
  contieneMascara: boolean;
} {
  if (!descripcion || typeof descripcion !== 'string') {
    return {
      descripcionSanitizada: '',
      contieneMascara: false,
    };
  }

  let contieneMascara = false;
  const descripcionSanitizada = descripcion.replace(PATRON_NUMEROS_SENSIBLES, () => {
    contieneMascara = true;
    return '***';
  });

  return {
    descripcionSanitizada,
    contieneMascara,
  };
}

/**
 * Aplica la reducción y enmascaramiento de privacidad sobre un lote de movimientos crudos.
 *
 * @param movimientos Lista de movimientos crudos parseados en la Etapa 1
 * @returns Lista de movimientos reducidos con descripciones sanitizadas
 */
export function reducirDatos(movimientos: MovimientoCrudo[]): MovimientoReducido[] {
  if (!Array.isArray(movimientos)) {
    return [];
  }

  return movimientos.map((mov) => {
    const { descripcionSanitizada, contieneMascara } = sanitizarDescripcion(mov.descripcion);

    return {
      ...mov,
      descripcionOriginal: mov.descripcion,
      descripcion: descripcionSanitizada,
      contieneMascara,
    };
  });
}
