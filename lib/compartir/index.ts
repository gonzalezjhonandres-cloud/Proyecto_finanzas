/**
 * Compartir mi mes: un mismo resumen en tres formatos (tarjeta, texto alternativo y guion de audio).
 *
 * Reglas de negocio (REGLAS_NEGOCIO.md, sección «Compartir mi mes»):
 *  - La ficha de hechos es la única fuente: cinco datos del mes ya aprobado.
 *  - Los tres formatos deben decir lo mismo que la ficha. Lo que no está en la ficha no se afirma.
 *  - Funciones puras: no leen ni guardan nada, y no llaman a ningún servicio externo.
 */

export interface FichaHechos {
  mes: number;
  anio: number;
  etiquetaMes: string; // por ejemplo «noviembre de 2026»
  ingresos: number;
  gastos: number;
  saldoLibre: number;
  colchonMes: number;
}

export type ClaveDato = 'mes' | 'ingresos' | 'gastos' | 'saldoLibre' | 'colchon';
export type ClaveFormato = 'tarjeta' | 'textoAlternativo' | 'guion';

export interface TextosCompartir {
  tarjeta: string;
  textoAlternativo: string;
  guion: string;
}

export interface CeldaConsistencia {
  dato: ClaveDato;
  formato: ClaveFormato;
  coincide: boolean;
  esperado: string;
}

export interface ResultadoConsistencia {
  celdas: CeldaConsistencia[];
  /** Cifras que aparecen en un formato y no están en la ficha (por ejemplo, una meta inventada). */
  cifrasAjenas: Record<ClaveFormato, number[]>;
  todoCoincide: boolean;
}

export const NOMBRES_MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export const ETIQUETAS_DATO: Record<ClaveDato, string> = {
  mes: 'Mes',
  ingresos: 'Total de ingresos',
  gastos: 'Total de gastos',
  saldoLibre: 'Saldo libre',
  colchon: 'Aporte al colchón',
};

export const ETIQUETAS_FORMATO: Record<ClaveFormato, string> = {
  tarjeta: 'Tarjeta',
  textoAlternativo: 'Texto alternativo',
  guion: 'Guion de audio',
};

export const ETIQUETA_PROCEDENCIA =
  'Resumen preparado con apoyo de IA y revisado por una persona';

/** Escribe una cifra con punto de miles: 3800000 -> «3.800.000». */
export function formatearCifra(valor: number): string {
  const entero = Math.round(Math.abs(valor));
  const conPuntos = entero.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (valor < 0 ? '-' : '') + conPuntos;
}

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Etapa 1: arma la ficha con los cinco datos del mes. */
export function construirFicha(
  totales: { ingresos: number; gastos: number; saldoLibre: number; ahorroColchonMes: number },
  mes: number,
  anio: number
): FichaHechos {
  return {
    mes,
    anio,
    etiquetaMes: `${NOMBRES_MESES[mes - 1]} de ${anio}`,
    ingresos: Math.round(totales.ingresos),
    gastos: Math.round(totales.gastos),
    saldoLibre: Math.round(totales.saldoLibre),
    colchonMes: Math.round(totales.ahorroColchonMes),
  };
}

/** Formato 1: el texto que va dentro de la tarjeta. */
export function generarTextoTarjeta(f: FichaHechos): string {
  return [
    `Mi mes: ${f.etiquetaMes}`,
    `Ingresos: $${formatearCifra(f.ingresos)}`,
    `Gastos: $${formatearCifra(f.gastos)}`,
    `Saldo libre: $${formatearCifra(f.saldoLibre)}`,
    `Aporte al colchón: $${formatearCifra(f.colchonMes)}`,
  ].join('\n');
}

/** Formato 2: lo que recibe una persona que no puede ver la tarjeta. */
export function generarTextoAlternativo(f: FichaHechos): string {
  return (
    `Tarjeta con el resumen de ${f.etiquetaMes}: ingresos de $${formatearCifra(f.ingresos)}, ` +
    `gastos de $${formatearCifra(f.gastos)}, saldo libre de $${formatearCifra(f.saldoLibre)} ` +
    `y un aporte al colchón de $${formatearCifra(f.colchonMes)}.`
  );
}

/** Formato 3: el guion que lee la voz del navegador. Pensado para unos 20 segundos. */
export function generarGuion(f: FichaHechos): string {
  return (
    `Este es el resumen de ${f.etiquetaMes}. ` +
    `Entraron ${formatearCifra(f.ingresos)} pesos y salieron ${formatearCifra(f.gastos)} pesos. ` +
    `El saldo libre fue de ${formatearCifra(f.saldoLibre)} pesos. ` +
    `Al colchón se aportaron ${formatearCifra(f.colchonMes)} pesos.`
  );
}

export function generarTextos(f: FichaHechos): TextosCompartir {
  return {
    tarjeta: generarTextoTarjeta(f),
    textoAlternativo: generarTextoAlternativo(f),
    guion: generarGuion(f),
  };
}

/** Saca todas las cifras de un texto: «$3.800.000» y «3800000» valen lo mismo. */
export function extraerCifras(texto: string): number[] {
  const encontrados = texto.match(/\d{1,3}(?:\.\d{3})+|\d+/g) || [];
  return encontrados.map((n) => parseInt(n.replace(/\./g, ''), 10));
}

/**
 * Punto de control: compara cada formato contra la ficha, dato por dato.
 * Un dato ausente o con otro valor es NO COINCIDE.
 */
export function verificarConsistencia(f: FichaHechos, textos: TextosCompartir): ResultadoConsistencia {
  const formatos: ClaveFormato[] = ['tarjeta', 'textoAlternativo', 'guion'];
  const valores: Record<Exclude<ClaveDato, 'mes'>, number> = {
    ingresos: Math.abs(f.ingresos),
    gastos: Math.abs(f.gastos),
    saldoLibre: Math.abs(f.saldoLibre),
    colchon: Math.abs(f.colchonMes),
  };
  const celdas: CeldaConsistencia[] = [];
  const cifrasAjenas: Record<ClaveFormato, number[]> = { tarjeta: [], textoAlternativo: [], guion: [] };

  for (const formato of formatos) {
    const texto = textos[formato] || '';
    const cifras = extraerCifras(texto);

    celdas.push({
      dato: 'mes',
      formato,
      coincide: normalizar(texto).includes(normalizar(f.etiquetaMes)),
      esperado: f.etiquetaMes,
    });

    (Object.keys(valores) as Array<Exclude<ClaveDato, 'mes'>>).forEach((dato) => {
      celdas.push({
        dato,
        formato,
        coincide: cifras.includes(valores[dato]),
        esperado: `$${formatearCifra(valores[dato])}`,
      });
    });

    // Cifras de dinero (mil o más) que no salen de la ficha. El año no cuenta.
    const permitidas = new Set<number>([...Object.values(valores), f.anio]);
    cifrasAjenas[formato] = cifras.filter((c) => c >= 1000 && !permitidas.has(c));
  }

  const todoCoincide =
    celdas.every((c) => c.coincide) && formatos.every((fm) => cifrasAjenas[fm].length === 0);

  return { celdas, cifrasAjenas, todoCoincide };
}
