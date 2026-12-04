/**
 * Suite de Pruebas Automatizadas de Integridad y Clasificación (TypeScript)
 * Finanzas Claras - QA Automatizado
 *
 * Evalúa rigurosamente los tres casos de prueba solicitados:
 *   - CASO 1: Correcto con pendiente de resolución (M6 en conflicto, M2 enmascarado).
 *   - CASO 2: Duplicado y omitido (repite M5, falta M6 -> falla Control B y C).
 *   - CASO 3: Séptimo movimiento no declarado (M7 -> falla Control A, C y D Gastos).
 *
 * Ejecución:
 *   npx tsx tests/casos-importacion.ts
 *   o
 *   node --loader ts-node/esm tests/casos-importacion.ts
 */

import {
  MetadatosDeclarados,
  pipelinePrevisualizar,
  validarParaAprobacion,
} from '../lib/importacion';

let totalAserciones = 0;
let asercionesExitosas = 0;
let asercionesFallidas = 0;

function evaluarAsercion(descripcion: string, condicion: boolean, detalleSiFalla: string = ''): boolean {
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
console.log('   FINANZAS CLARAS - SUITE DE PRUEBAS AUTOMATIZADAS (TypeScript)   ');
console.log('   Módulo: lib/importacion/ (Pipeline de Integridad y Clasificación)   ');
console.log('======================================================================\n');

// ----------------------------------------------------------------------------
// CASO 1: Correcto con pendiente de resolución
// ----------------------------------------------------------------------------
console.log('----------------------------------------------------------------------');
console.log('CASO 1: Correcto con pendiente de resolución');
console.log('----------------------------------------------------------------------');

const caso1Declarado: MetadatosDeclarados = {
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
  v1.controlB.conforme === true && (v1.controlB.detalles?.length ?? 0) === 0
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
  movM2?.descripcion === 'Arriendo apartamento transferencia cta 000-***-33',
  `Obtenido: "${movM2?.descripcion}"`
);
evaluarAsercion(
  'M2 marca flag contieneMascara como true',
  movM2?.contieneMascara === true
);
evaluarAsercion(
  'M2 conserva descripcionOriginal intacta',
  movM2?.descripcionOriginal === 'Arriendo apartamento transferencia cta 000-111222-33'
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
  (movM6?.palabraDetonante?.includes('Conflicto entre') ?? false) &&
    (movM6?.palabraDetonante?.includes('farmacia') ?? false) &&
    (movM6?.palabraDetonante?.includes('urgencia') ?? false)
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

const caso2Declarado: MetadatosDeclarados = {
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
    (v2.controlB.detalles?.some((d) => d.includes('M5') && d.includes('2 veces')) ?? false)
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

const caso3Declarado: MetadatosDeclarados = {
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
  v3.controlB.conforme === true && (v3.controlB.detalles?.length ?? 0) === 0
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
console.log('   RESUMEN CONSOLIDADO DE EJECUCIÓN (TypeScript)   ');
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
