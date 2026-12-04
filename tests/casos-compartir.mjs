/**
 * Pruebas de «Compartir mi mes» (lib/compartir).
 * Ejecución: node tests/casos-compartir.mjs   (requiere Node 22.18 o superior)
 */
import assert from 'node:assert/strict';
import { construirFicha, generarTextos, verificarConsistencia } from '../lib/compartir/index.ts';

let pasan = 0;
function caso(nombre, fn) {
  fn();
  pasan += 1;
  console.log('PASA  ' + nombre);
}
const celda = (r, dato, formato) => r.celdas.find((c) => c.dato === dato && c.formato === formato);

// Mes demo: noviembre de 2026
const totales = { ingresos: 3800000, gastos: 2610000, saldoLibre: 1190000, ahorroColchonMes: 400000 };
const ficha = construirFicha(totales, 11, 2026);

caso('CASO 1 (correcto): la ficha tiene los cinco datos del mes demo', () => {
  assert.equal(ficha.etiquetaMes, 'noviembre de 2026');
  assert.equal(ficha.ingresos, 3800000);
  assert.equal(ficha.gastos, 2610000);
  assert.equal(ficha.saldoLibre, 1190000);
  assert.equal(ficha.colchonMes, 400000);
});

caso('CASO 1 (correcto): los tres formatos coinciden en los cinco datos', () => {
  const r = verificarConsistencia(ficha, generarTextos(ficha));
  assert.equal(r.celdas.length, 15);
  assert.ok(r.celdas.every((c) => c.coincide));
  assert.equal(r.todoCoincide, true);
});

caso('CASO 2 (cifra cambiada): 3.800.000 pasa a 3.900.000 en el guion', () => {
  const t = generarTextos(ficha);
  t.guion = t.guion.replace('3.800.000', '3.900.000');
  const r = verificarConsistencia(ficha, t);
  assert.equal(celda(r, 'ingresos', 'guion').coincide, false);
  assert.deepEqual(r.cifrasAjenas.guion, [3900000]);
  assert.equal(celda(r, 'ingresos', 'tarjeta').coincide, true);
  assert.equal(r.todoCoincide, false);
});

caso('CASO 3 (dato ausente): se borra el colchón del texto alternativo', () => {
  const t = generarTextos(ficha);
  t.textoAlternativo = t.textoAlternativo.replace(' y un aporte al colchón de $400.000', '');
  const r = verificarConsistencia(ficha, t);
  assert.equal(celda(r, 'colchon', 'textoAlternativo').coincide, false);
  assert.equal(r.todoCoincide, false);
});

caso('CASO 4 (dato inventado): la tarjeta agrega una meta que no está en la ficha', () => {
  const t = generarTextos(ficha);
  t.tarjeta += '\nMeta de diciembre: $2.000.000';
  const r = verificarConsistencia(ficha, t);
  assert.deepEqual(r.cifrasAjenas.tarjeta, [2000000]);
  assert.equal(r.todoCoincide, false);
});

caso('CASO 5 (mes cambiado): el guion dice octubre', () => {
  const t = generarTextos(ficha);
  t.guion = t.guion.replace('noviembre', 'octubre');
  const r = verificarConsistencia(ficha, t);
  assert.equal(celda(r, 'mes', 'guion').coincide, false);
});

console.log('\n' + pasan + ' de 6 casos pasan.');
