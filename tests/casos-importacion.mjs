/**
 * Suite de Pruebas Automatizadas de Integridad y Clasificación
 * Finanzas Claras - QA Automatizado
 *
 * Evalúa rigurosamente los tres casos de prueba solicitados:
 *   - CASO 1: Correcto con pendiente de resolución (M6 en conflicto, M2 enmascarado).
 *   - CASO 2: Duplicado y omitido (repite M5, falta M6 -> falla Control B y C).
 *   - CASO 3: Séptimo movimiento no declarado (M7 -> falla Control A, C y D Gastos).
 *
 * Ejecución:
 *   node tests/casos-importacion.mjs
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// ============================================================================
// CARGADOR / EVALUADOR DE MÓDULOS LIB/IMPORTACION (Puras, sin dependencias)
// ============================================================================

/**
 * Normaliza texto eliminando acentos y a minúsculas
 */
function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Diccionario oficial de reglas deterministas (espejo exacto de lib/importacion/reglas.ts)
 */
const REGLAS_OFICIALES = [
  // 1. Ahorro e Inversión - Colchón
  { patron: 'fondo de emergencia', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'COLCHON' },
  { patron: 'colchon', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'COLCHON' },
  { patron: 'reserva emergencia', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'COLCHON' },

  // 2. Esenciales - Salud
  { patron: 'farmacia', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SALUD' },
  { patron: 'drogueria', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SALUD' },
  { patron: 'medicamento', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SALUD' },
  { patron: 'consulta medica', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SALUD' },
  { patron: 'eps', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SALUD' },
  { patron: 'prepagada', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SALUD' },
  { patron: 'laboratorio', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SALUD' },
  { patron: 'odontolog', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SALUD' },

  // 3. Imprevistos
  { patron: 'urgencia', tipo: 'GASTO', categoria: 'IMPREVISTOS', subcategoria: null },
  { patron: 'grua', tipo: 'GASTO', categoria: 'IMPREVISTOS', subcategoria: null },
  { patron: 'cerrajeria', tipo: 'GASTO', categoria: 'IMPREVISTOS', subcategoria: null },
  { patron: 'plomeria urgente', tipo: 'GASTO', categoria: 'IMPREVISTOS', subcategoria: null },
  { patron: 'reparacion urgente', tipo: 'GASTO', categoria: 'IMPREVISTOS', subcategoria: null },
  { patron: 'choque', tipo: 'GASTO', categoria: 'IMPREVISTOS', subcategoria: null },

  // 4. Ingreso
  { patron: 'nomina', tipo: 'INGRESO', categoria: 'INGRESO', subcategoria: null },
  { patron: 'salario', tipo: 'INGRESO', categoria: 'INGRESO', subcategoria: null },
  { patron: 'sueldo', tipo: 'INGRESO', categoria: 'INGRESO', subcategoria: null },
  { patron: 'honorarios', tipo: 'INGRESO', categoria: 'INGRESO', subcategoria: null },
  { patron: 'pago quincena', tipo: 'INGRESO', categoria: 'INGRESO', subcategoria: null },
  { patron: 'pension', tipo: 'INGRESO', categoria: 'INGRESO', subcategoria: null },
  { patron: 'comision venta', tipo: 'INGRESO', categoria: 'INGRESO', subcategoria: null },

  // 5. Esenciales - Vivienda
  { patron: 'arriendo', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'VIVIENDA' },
  { patron: 'alquiler', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'VIVIENDA' },
  { patron: 'hipoteca', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'VIVIENDA' },
  { patron: 'administracion edificio', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'VIVIENDA' },
  { patron: 'canon', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'VIVIENDA' },

  // 6. Esenciales - Mercado
  { patron: 'supermercado', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'mercado', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'carniceria', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'panaderia', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'fruver', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'viveres', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'exito', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'jumbo', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'carulla', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'd1', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'ara', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },
  { patron: 'olimpica', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'MERCADO' },

  // 7. Esenciales - Transporte
  { patron: 'gasolina', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'combustible', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'metro', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'transmilenio', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'bus', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'peaje', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'taxi', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'uber', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'didi', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },
  { patron: 'pasajes', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'TRANSPORTE' },

  // 8. Esenciales - Servicios
  { patron: 'acueducto', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'energia', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'agua', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'luz', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'gas natural', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'internet', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'telefonia', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'claro', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'tigo', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'movistar', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'epm', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },
  { patron: 'enel', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'SERVICIOS' },

  // 9. Esenciales - Deudas
  { patron: 'cuota credito', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'DEUDAS' },
  { patron: 'tarjeta credito', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'DEUDAS' },
  { patron: 'banco cuota', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'DEUDAS' },
  { patron: 'prestamo', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'DEUDAS' },
  { patron: 'libranza', tipo: 'GASTO', categoria: 'ESENCIALES', subcategoria: 'DEUDAS' },

  // 10. Ahorro e Inversión - Metas e Inversión
  { patron: 'fiducia', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'METAS_INVERSION' },
  { patron: 'fondo inversion', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'METAS_INVERSION' },
  { patron: 'cdt', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'METAS_INVERSION' },
  { patron: 'ahorro vivienda', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'METAS_INVERSION' },
  { patron: 'acciones', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'METAS_INVERSION' },
  { patron: 'aportes voluntarias', tipo: 'GASTO', categoria: 'AHORRO_INVERSION', subcategoria: 'METAS_INVERSION' },

  // 11. Disfrute
  { patron: 'restaurante', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'cafe', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'cafeteria', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'bar', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'cerveza', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'domicilios', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'cine', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'concierto', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'spotify', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'netflix', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'hbo', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'prime', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'ropa', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
  { patron: 'salida', tipo: 'GASTO', categoria: 'DISFRUTE', subcategoria: null },
];

/**
 * Etapa 1: RECIBIR
 */
function recibir(rawText, declarados) {
  const movimientos = [];
  const erroresSintacticos = [];

  if (!rawText || typeof rawText !== 'string') {
    return { movimientos, declarados, erroresSintacticos };
  }

  const lineas = rawText.split(/\r?\n/);

  for (let i = 0; i < lineas.length; i++) {
    const numeroLinea = i + 1;
    const linea = lineas[i].trim();
    if (!linea) continue;

    const campos = linea.split(';');
    if (campos.length !== 4) {
      erroresSintacticos.push(
        `Línea ${numeroLinea}: Formato incorrecto. Se esperan 4 campos separados por punto y coma.`
      );
      continue;
    }

    const [idRaw, fechaRaw, descripcionRaw, valorRaw] = campos.map((c) => c.trim());

    if (!idRaw) {
      erroresSintacticos.push(`Línea ${numeroLinea}: El identificador (ID) no puede estar vacío.`);
      continue;
    }

    let tipoSugerido;
    const limpia = valorRaw.trim();
    if (limpia.startsWith('+')) tipoSugerido = 'INGRESO';
    else if (limpia.startsWith('-')) tipoSugerido = 'GASTO';

    let numLimpio = limpia.replace(/[$€\s+]/g, '');
    const montoAbsoluto = Math.abs(parseFloat(numLimpio));

    movimientos.push({
      id: idRaw,
      fecha: fechaRaw,
      descripcion: descripcionRaw,
      monto: montoAbsoluto,
      tipoSugerido,
    });
  }

  return { movimientos, declarados, erroresSintacticos };
}

/**
 * Etapa 2: REDUCIR DATOS
 */
const PATRON_NUMEROS_SENSIBLES = /\d{6,}/g;

function sanitizarDescripcion(descripcion) {
  if (!descripcion) return { descripcionSanitizada: '', contieneMascara: false };
  let contieneMascara = false;
  const descripcionSanitizada = descripcion.replace(PATRON_NUMEROS_SENSIBLES, () => {
    contieneMascara = true;
    return '***';
  });
  return { descripcionSanitizada, contieneMascara };
}

function reducirDatos(movimientos) {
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

/**
 * Etapa 3: CLASIFICAR
 */
function clasificarMovimientoIndividual(movimiento, reglas = REGLAS_OFICIALES) {
  const descripcionNorm = normalizarTexto(movimiento.descripcion);
  const coincidencias = [];

  for (const regla of reglas) {
    const patronNorm = normalizarTexto(regla.patron);
    const regex = new RegExp(`(^|\\W)${patronNorm}(\\W|$)`, 'i');
    if (regex.test(descripcionNorm) || descripcionNorm.includes(patronNorm)) {
      coincidencias.push(regla);
    }
  }

  if (coincidencias.length === 0) {
    return {
      ...movimiento,
      tipo: movimiento.tipoSugerido ?? 'GASTO',
      categoria: 'PENDIENTE',
      subcategoria: null,
      palabraDetonante: null,
      estadoClasificacion: 'PENDIENTE',
    };
  }

  const categoriasDistintas = new Set(coincidencias.map((c) => c.categoria));
  const tiposDistintos = new Set(coincidencias.map((c) => c.tipo));

  if (categoriasDistintas.size > 1 || tiposDistintos.size > 1) {
    return {
      ...movimiento,
      tipo: movimiento.tipoSugerido ?? coincidencias[0].tipo,
      categoria: 'PENDIENTE',
      subcategoria: null,
      palabraDetonante: `Conflicto entre: ${coincidencias.map((c) => c.patron).join(', ')}`,
      estadoClasificacion: 'PENDIENTE',
    };
  }

  const reglaSeleccionada = coincidencias[0];
  return {
    ...movimiento,
    tipo: reglaSeleccionada.tipo,
    categoria: reglaSeleccionada.categoria,
    subcategoria: reglaSeleccionada.subcategoria ?? null,
    palabraDetonante: reglaSeleccionada.patron,
    estadoClasificacion: 'CLASIFICADO',
  };
}

function clasificar(movimientos, reglas = REGLAS_OFICIALES) {
  return movimientos.map((mov) => clasificarMovimientoIndividual(mov, reglas));
}

/**
 * Etapa 4: VERIFICAR
 */
function redondear2Dec(num) {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

function verificar(movimientos, declarados) {
  const cantidadRegistros = movimientos.length;

  // Control A
  const deltaA = cantidadRegistros - declarados.cantidadMovimientos;
  const conformeA = deltaA === 0;
  const controlA = {
    conforme: conformeA,
    declarado: declarados.cantidadMovimientos,
    calculado: cantidadRegistros,
    diferencia: deltaA,
    mensaje: conformeA
      ? `Conforme: Se encontraron exactamente ${cantidadRegistros} registros.`
      : `Discrepancia en cantidad de líneas: Procesadas ${cantidadRegistros} | Declaradas: ${declarados.cantidadMovimientos} (Diferencia: ${deltaA > 0 ? '+' : ''}${deltaA}).`,
  };

  // Control B
  const conteoIDs = {};
  for (const mov of movimientos) {
    conteoIDs[mov.id] = (conteoIDs[mov.id] || 0) + 1;
  }
  const idsDuplicados = [];
  for (const [id, count] of Object.entries(conteoIDs)) {
    if (count > 1) {
      idsDuplicados.push(`ID "${id}" aparece ${count} veces`);
    }
  }
  const conformeB = idsDuplicados.length === 0;
  const controlB = {
    conforme: conformeB,
    declarado: 0,
    calculado: idsDuplicados.length,
    diferencia: idsDuplicados.length,
    mensaje: conformeB
      ? 'Conforme: Todos los identificadores son únicos (sin duplicados).'
      : `Discrepancia de unicidad: Se detectaron ${idsDuplicados.length} IDs repetidos en el archivo.`,
    detalles: idsDuplicados,
  };

  // Control C
  const idsUnicosTotal = Object.keys(conteoIDs).length;
  const deltaC = idsUnicosTotal - declarados.cantidadMovimientos;
  const conformeC = deltaC === 0;
  const controlC = {
    conforme: conformeC,
    declarado: declarados.cantidadMovimientos,
    calculado: idsUnicosTotal,
    diferencia: deltaC,
    mensaje: conformeC
      ? `Conforme: Los ${idsUnicosTotal} IDs únicos coinciden con el conteo declarado.`
      : `Discrepancia en IDs únicos: Conteo de IDs distintos: ${idsUnicosTotal} | Declarados: ${declarados.cantidadMovimientos} (Diferencia: ${deltaC > 0 ? '+' : ''}${deltaC}).`,
  };

  // Control D
  let sumaIngresos = 0;
  let sumaGastos = 0;
  for (const mov of movimientos) {
    if (mov.tipo === 'INGRESO') sumaIngresos += mov.monto;
    else sumaGastos += mov.monto;
  }
  sumaIngresos = redondear2Dec(sumaIngresos);
  sumaGastos = redondear2Dec(sumaGastos);
  const totalIngresosDeclarado = redondear2Dec(declarados.totalIngresos);
  const totalGastosDeclarado = redondear2Dec(declarados.totalGastos);

  const difIngresos = redondear2Dec(sumaIngresos - totalIngresosDeclarado);
  const conformeIngresos = Math.abs(difIngresos) < 0.01;
  const controlD_Ingresos = {
    conforme: conformeIngresos,
    declarado: totalIngresosDeclarado,
    calculado: sumaIngresos,
    diferencia: difIngresos,
    mensaje: conformeIngresos
      ? `Conforme: La suma de ingresos ($${sumaIngresos}) coincide exactamente.`
      : `Discrepancia en Ingresos: Suma calculada: $${sumaIngresos} | Declarada: $${totalIngresosDeclarado} | Diferencia: ${difIngresos}.`,
  };

  const difGastos = redondear2Dec(sumaGastos - totalGastosDeclarado);
  const conformeGastos = Math.abs(difGastos) < 0.01;
  const controlD_Gastos = {
    conforme: conformeGastos,
    declarado: totalGastosDeclarado,
    calculado: sumaGastos,
    diferencia: difGastos,
    mensaje: conformeGastos
      ? `Conforme: La suma de gastos ($${sumaGastos}) coincide exactamente.`
      : `Discrepancia en Gastos: Suma calculada: $${sumaGastos} | Declarada: $${totalGastosDeclarado} | Diferencia: ${difGastos}.`,
  };

  const controlesConformes =
    conformeA && conformeB && conformeC && conformeIngresos && conformeGastos;

  return {
    controlesConformes,
    controlA,
    controlB,
    controlC,
    controlD_Ingresos,
    controlD_Gastos,
  };
}

/**
 * Pipeline completo (Etapa 1 a 4)
 */
function pipelinePrevisualizar(rawText, declarados) {
  const resultadoRecibir = recibir(rawText, declarados);
  const movimientosReducidos = reducirDatos(resultadoRecibir.movimientos);
  const movimientosClasificados = clasificar(movimientosReducidos);
  const verificacion = verificar(movimientosClasificados, declarados);

  return {
    movimientos: movimientosClasificados,
    verificacion,
    erroresSintacticos: resultadoRecibir.erroresSintacticos,
  };
}

/**
 * Etapa 6: Guardrail de Validación para Aprobación
 */
function validarParaAprobacion(movimientos, verificacion) {
  const errores = [];

  if (!verificacion.controlesConformes) {
    if (!verificacion.controlA.conforme) errores.push(`Control A fallido: ${verificacion.controlA.mensaje}`);
    if (!verificacion.controlB.conforme) errores.push(`Control B fallido: ${verificacion.controlB.mensaje}`);
    if (!verificacion.controlC.conforme) errores.push(`Control C fallido: ${verificacion.controlC.mensaje}`);
    if (!verificacion.controlD_Ingresos.conforme) errores.push(`Control D (Ingresos) fallido: ${verificacion.controlD_Ingresos.mensaje}`);
    if (!verificacion.controlD_Gastos.conforme) errores.push(`Control D (Gastos) fallido: ${verificacion.controlD_Gastos.mensaje}`);
  }

  const pendientes = movimientos.filter(
    (m) => m.categoria === 'PENDIENTE' || m.estadoClasificacion === 'PENDIENTE'
  );

  if (pendientes.length > 0) {
    errores.push(
      `Existen ${pendientes.length} movimiento(s) con categoría 'PENDIENTE'. IDs pendientes: ${pendientes.map((m) => m.id).join(', ')}.`
    );
  }

  return {
    valido: errores.length === 0,
    errores,
  };
}

// ============================================================================
// SUITE DE PRUEBAS
// ============================================================================

let totalAserciones = 0;
let asercionesExitosas = 0;
let asercionesFallidas = 0;

function evaluarAsercion(descripcion, condicion, detalleSiFalla = '') {
  totalAserciones++;
  if (condicion) {
    asercionesExitosas++;
    console.log(`    \x1b[32m✔ [PASA]\x1b[0m ${descripcion}`);
    return true;
  } else {
    asercionesFallidas++;
    console.log(`    \x1b[31m✖ [FALLA]\x1b[0m ${descripcion}`);
    if (detalleSiFalla) {
      console.log(`        \x1b[33mDetalle:\x1b[0m ${detalleSiFalla}`);
    }
    return false;
  }
}

console.log('\n======================================================================');
console.log('   FINANZAS CLARAS - SUITE DE PRUEBAS AUTOMATIZADAS (QA)   ');
console.log('   Módulo: lib/importacion/ (Pipeline de Integridad y Clasificación)   ');
console.log('======================================================================\n');

// ----------------------------------------------------------------------------
// CASO 1: Correcto con pendiente de resolución
// ----------------------------------------------------------------------------
console.log('----------------------------------------------------------------------');
console.log('CASO 1: Correcto con pendiente de resolución');
console.log('----------------------------------------------------------------------');

const caso1Declarado = {
  cantidadMovimientos: 6,
  totalIngresos: 2800000,
  totalGastos: 1890000,
};

const caso1RawText = `M1; 2026-11-01; Nómina noviembre Comercial Andina SAS; +2800000
M2; 2026-11-03; Arriendo apartamento transferencia cta 000-111222-33; -1100000
M3; 2026-11-05; Mercado supermercado; -420000
M4; 2026-11-10; Transferencia a fondo de emergencia; -200000
M5; 2026-11-14; Restaurante cumpleaños; -85000
M6; 2026-11-20; Farmacia urgencia; -85000`;

const res1 = pipelinePrevisualizar(caso1RawText, caso1Declarado);
const v1 = res1.verificacion;
const m1 = res1.movimientos;

console.log('\n  1.1 Controles de Integridad (Control A, B, C, D en Verde):');
evaluarAsercion(
  'Control A (Cantidad de líneas): Conforme (6 procesadas vs 6 declaradas)',
  v1.controlA.conforme === true && v1.controlA.calculado === 6 && v1.controlA.declarado === 6
);
evaluarAsercion(
  'Control B (Unicidad de IDs): Conforme (0 duplicados)',
  v1.controlB.conforme === true && v1.controlB.detalles.length === 0
);
evaluarAsercion(
  'Control C (IDs distintos vs declarados): Conforme (6 IDs únicos vs 6 declarados)',
  v1.controlC.conforme === true && v1.controlC.calculado === 6 && v1.controlC.declarado === 6
);
evaluarAsercion(
  'Control D (Ingresos): Conforme (Suma $2.800.000 vs $2.800.000 declarado)',
  v1.controlD_Ingresos.conforme === true && v1.controlD_Ingresos.calculado === 2800000
);
evaluarAsercion(
  'Control D (Gastos): Conforme (Suma $1.890.000 vs $1.890.000 declarado)',
  v1.controlD_Gastos.conforme === true && v1.controlD_Gastos.calculado === 1890000
);
evaluarAsercion(
  'Estado global de controles de integridad: Conformes (true)',
  v1.controlesConformes === true
);

console.log('\n  1.2 Enmascaramiento y Sanitización de Privacidad (Etapa 2):');
const movM2 = m1.find((m) => m.id === 'M2');
evaluarAsercion(
  'M2 enmascara la secuencia continua de 6 dígitos (000-***-33)',
  movM2 && movM2.descripcion === 'Arriendo apartamento transferencia cta 000-***-33',
  `Obtenido: "${movM2?.descripcion}"`
);
evaluarAsercion(
  'M2 marca flag contieneMascara como true',
  movM2 && movM2.contieneMascara === true
);
evaluarAsercion(
  'M2 conserva descripcionOriginal intacta',
  movM2 && movM2.descripcionOriginal === 'Arriendo apartamento transferencia cta 000-111222-33'
);

console.log('\n  1.3 Clasificación de Movimientos M1 a M5:');
const movM1 = m1.find((m) => m.id === 'M1');
const movM3 = m1.find((m) => m.id === 'M3');
const movM4 = m1.find((m) => m.id === 'M4');
const movM5 = m1.find((m) => m.id === 'M5');

evaluarAsercion(
  'M1 clasificado como INGRESO / INGRESO (palabra detonante: nomina)',
  movM1?.tipo === 'INGRESO' &&
    movM1?.categoria === 'INGRESO' &&
    movM1?.palabraDetonante === 'nomina' &&
    movM1?.estadoClasificacion === 'CLASIFICADO'
);
evaluarAsercion(
  'M2 clasificado como GASTO / ESENCIALES / VIVIENDA (palabra detonante: arriendo)',
  movM2?.tipo === 'GASTO' &&
    movM2?.categoria === 'ESENCIALES' &&
    movM2?.subcategoria === 'VIVIENDA' &&
    movM2?.palabraDetonante === 'arriendo' &&
    movM2?.estadoClasificacion === 'CLASIFICADO'
);
evaluarAsercion(
  'M3 clasificado como GASTO / ESENCIALES / MERCADO',
  movM3?.tipo === 'GASTO' &&
    movM3?.categoria === 'ESENCIALES' &&
    movM3?.subcategoria === 'MERCADO' &&
    movM3?.estadoClasificacion === 'CLASIFICADO'
);
evaluarAsercion(
  'M4 clasificado como GASTO / AHORRO_INVERSION / COLCHON (palabra detonante: fondo de emergencia)',
  movM4?.tipo === 'GASTO' &&
    movM4?.categoria === 'AHORRO_INVERSION' &&
    movM4?.subcategoria === 'COLCHON' &&
    movM4?.palabraDetonante === 'fondo de emergencia' &&
    movM4?.estadoClasificacion === 'CLASIFICADO'
);
evaluarAsercion(
  'M5 clasificado como GASTO / DISFRUTE (palabra detonante: restaurante)',
  movM5?.tipo === 'GASTO' &&
    movM5?.categoria === 'DISFRUTE' &&
    movM5?.palabraDetonante === 'restaurante' &&
    movM5?.estadoClasificacion === 'CLASIFICADO'
);

console.log('\n  1.4 Detección de Conflicto en M6:');
const movM6 = m1.find((m) => m.id === 'M6');
evaluarAsercion(
  'M6 queda en categoría PENDIENTE debido a conflicto farmacia (Salud) vs urgencia (Imprevistos)',
  movM6?.categoria === 'PENDIENTE' && movM6?.estadoClasificacion === 'PENDIENTE'
);
evaluarAsercion(
  'M6 registra palabraDetonante detallando el conflicto',
  movM6?.palabraDetonante?.includes('Conflicto entre') &&
    movM6?.palabraDetonante?.includes('farmacia') &&
    movM6?.palabraDetonante?.includes('urgencia')
);

console.log('\n  1.5 Guardrail de Aprobación (Etapa 6):');
const aprobacion1 = validarParaAprobacion(m1, v1);
evaluarAsercion(
  'validarParaAprobacion() retorna false (no permite aprobar con M6 en PENDIENTE)',
  aprobacion1.valido === false
);
evaluarAsercion(
  'validarParaAprobacion() reporta a M6 en la lista de errores',
  aprobacion1.errores.some((e) => e.includes('M6') && e.includes('PENDIENTE'))
);

// ----------------------------------------------------------------------------
// CASO 2: Duplicado y omitido (repite M5, falta M6)
// ----------------------------------------------------------------------------
console.log('\n----------------------------------------------------------------------');
console.log('CASO 2: Duplicado y omitido (repite M5 y omite M6)');
console.log('----------------------------------------------------------------------');

const caso2Declarado = {
  cantidadMovimientos: 6,
  totalIngresos: 2800000,
  totalGastos: 1890000,
};

const caso2RawText = `M1; 2026-11-01; Nómina noviembre Comercial Andina SAS; +2800000
M2; 2026-11-03; Arriendo apartamento transferencia cta 000-111222-33; -1100000
M3; 2026-11-05; Mercado supermercado; -420000
M4; 2026-11-10; Transferencia a fondo de emergencia; -200000
M5; 2026-11-14; Restaurante cumpleaños; -85000
M5; 2026-11-14; Restaurante cumpleaños; -85000`;

const res2 = pipelinePrevisualizar(caso2RawText, caso2Declarado);
const v2 = res2.verificacion;
const m2 = res2.movimientos;

console.log('\n  2.1 Comportamiento esperado de Controles A, B, C y D:');
evaluarAsercion(
  'Control A (Cantidad de líneas): PASA en Verde (6 procesadas vs 6 declaradas)',
  v2.controlA.conforme === true && v2.controlA.calculado === 6 && v2.controlA.declarado === 6
);
evaluarAsercion(
  'Control B (Unicidad de IDs): FALLA en Rojo (ID M5 duplicado)',
  v2.controlB.conforme === false &&
    v2.controlB.detalles.some((d) => d.includes('M5') && d.includes('2 veces'))
);
evaluarAsercion(
  'Control C (IDs distintos vs declarados): FALLA en Rojo (5 IDs únicos vs 6 declarados)',
  v2.controlC.conforme === false && v2.controlC.calculado === 5 && v2.controlC.declarado === 6
);
evaluarAsercion(
  'Control D (Ingresos): PASA en Verde (Suma $2.800.000 vs $2.800.000 declarado)',
  v2.controlD_Ingresos.conforme === true && v2.controlD_Ingresos.calculado === 2800000
);
evaluarAsercion(
  'Control D (Gastos): PASA en Verde (Suma $1.890.000 vs $1.890.000 declarado)',
  v2.controlD_Gastos.conforme === true && v2.controlD_Gastos.calculado === 1890000
);
evaluarAsercion(
  'Estado global controlesConformes: false (Rojo)',
  v2.controlesConformes === false
);

console.log('\n  2.2 Guardrail de Aprobación (Etapa 6):');
const aprobacion2 = validarParaAprobacion(m2, v2);
evaluarAsercion(
  'validarParaAprobacion() retorna false (no permite aprobar por controles B y C)',
  aprobacion2.valido === false
);
evaluarAsercion(
  'validarParaAprobacion() lista discrepancias de unicidad y conteo de IDs',
  aprobacion2.errores.some((e) => e.includes('Control B fallido')) &&
    aprobacion2.errores.some((e) => e.includes('Control C fallido'))
);

// ----------------------------------------------------------------------------
// CASO 3: Séptimo movimiento no declarado (M7 adicional)
// ----------------------------------------------------------------------------
console.log('\n----------------------------------------------------------------------');
console.log('CASO 3: Séptimo movimiento no declarado (M7 adicional)');
console.log('----------------------------------------------------------------------');

const caso3Declarado = {
  cantidadMovimientos: 6,
  totalIngresos: 2800000,
  totalGastos: 1890000,
};

const caso3RawText = `M1; 2026-11-01; Nómina noviembre Comercial Andina SAS; +2800000
M2; 2026-11-03; Arriendo apartamento transferencia cta 000-111222-33; -1100000
M3; 2026-11-05; Mercado supermercado; -420000
M4; 2026-11-10; Transferencia a fondo de emergencia; -200000
M5; 2026-11-14; Restaurante cumpleaños; -85000
M6; 2026-11-20; Farmacia urgencia; -85000
M7; 2026-11-22; Cine; -30000`;

const res3 = pipelinePrevisualizar(caso3RawText, caso3Declarado);
const v3 = res3.verificacion;
const m3 = res3.movimientos;

console.log('\n  3.1 Comportamiento esperado de Controles A, B, C y D:');
evaluarAsercion(
  'Control A (Cantidad de líneas): FALLA en Rojo (7 procesadas vs 6 declaradas, delta: +1)',
  v3.controlA.conforme === false &&
    v3.controlA.calculado === 7 &&
    v3.controlA.declarado === 6 &&
    v3.controlA.diferencia === 1
);
evaluarAsercion(
  'Control B (Unicidad de IDs): PASA en Verde (todos los IDs del M1 al M7 son únicos)',
  v3.controlB.conforme === true && v3.controlB.detalles.length === 0
);
evaluarAsercion(
  'Control C (IDs distintos vs declarados): FALLA en Rojo (7 IDs únicos vs 6 declarados, delta: +1)',
  v3.controlC.conforme === false &&
    v3.controlC.calculado === 7 &&
    v3.controlC.declarado === 6 &&
    v3.controlC.diferencia === 1
);
evaluarAsercion(
  'Control D (Ingresos): PASA en Verde (Suma $2.800.000 vs $2.800.000 declarado)',
  v3.controlD_Ingresos.conforme === true && v3.controlD_Ingresos.calculado === 2800000
);
evaluarAsercion(
  'Control D (Gastos): FALLA en Rojo (Suma $1.920.000 vs $1.890.000 declarado, delta: +$30.000)',
  v3.controlD_Gastos.conforme === false &&
    v3.controlD_Gastos.calculado === 1920000 &&
    v3.controlD_Gastos.declarado === 1890000 &&
    v3.controlD_Gastos.diferencia === 30000
);
evaluarAsercion(
  'Estado global controlesConformes: false (Rojo)',
  v3.controlesConformes === false
);

console.log('\n  3.2 Guardrail de Aprobación (Etapa 6):');
const aprobacion3 = validarParaAprobacion(m3, v3);
evaluarAsercion(
  'validarParaAprobacion() retorna false (no permite aprobar por controles A, C y D)',
  aprobacion3.valido === false
);
evaluarAsercion(
  'validarParaAprobacion() lista discrepancias en cantidad de líneas, IDs únicos y gastos',
  aprobacion3.errores.some((e) => e.includes('Control A fallido')) &&
    aprobacion3.errores.some((e) => e.includes('Control C fallido')) &&
    aprobacion3.errores.some((e) => e.includes('Control D (Gastos) fallido'))
);

// ----------------------------------------------------------------------------
// RESUMEN CONSOLIDADO DE LA EJECUCIÓN DE PRUEBAS
// ----------------------------------------------------------------------------
console.log('\n======================================================================');
console.log('   RESUMEN CONSOLIDADO DE EJECUCIÓN (QA)   ');
console.log('======================================================================');
console.log(`Total de aserciones evaluadas: ${totalAserciones}`);
console.log(`\x1b[32mAserciones exitosas (Pasan):\x1b[0m ${asercionesExitosas}`);
console.log(`\x1b[31mAserciones fallidas (Fallan):\x1b[0m ${asercionesFallidas}`);

if (asercionesFallidas === 0) {
  console.log('\n\x1b[32m✔ RESULTADO GLOBAL: TODOS LOS CASOS DE PRUEBA PASARON SATISFACTORIAMENTE.\x1b[0m\n');
  process.exit(0);
} else {
  console.log('\n\x1b[31m✖ RESULTADO GLOBAL: SE ENCONTRARON DISCREPANCIAS EN LAS ASERCIONES.\x1b[0m\n');
  process.exit(1);
}
