'use client';

/**
 * Pantalla «Compartir mi mes».
 * Un mismo resumen en tres formatos (tarjeta, texto alternativo y audio) que salen de una sola ficha.
 * La app compara cada formato contra la ficha y una persona aprueba antes de compartir.
 * No usa servicios externos: el audio es la voz sintética del navegador y nada se publica.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ClaveDato,
  ClaveFormato,
  ETIQUETAS_DATO,
  ETIQUETAS_FORMATO,
  ETIQUETA_PROCEDENCIA,
  FichaHechos,
  NOMBRES_MESES,
  TextosCompartir,
  construirFicha,
  formatearCifra,
  generarTextos,
  verificarConsistencia,
} from '@/lib/compartir';

const DATOS: ClaveDato[] = ['mes', 'ingresos', 'gastos', 'saldoLibre', 'colchon'];
const FORMATOS: ClaveFormato[] = ['tarjeta', 'textoAlternativo', 'guion'];
const OBJETIVO_SEGUNDOS = 20;

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default function CompartirPage() {
  const [mes, setMes] = useState<number>(11); // Noviembre: mes de demostración
  const [anio, setAnio] = useState<number>(2026);
  const [ficha, setFicha] = useState<FichaHechos | null>(null);
  const [originales, setOriginales] = useState<TextosCompartir | null>(null);
  const [textos, setTextos] = useState<TextosCompartir | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sinMovimientos, setSinMovimientos] = useState<boolean>(false);

  const [revisadoPor, setRevisadoPor] = useState<string>('');
  const [aprobado, setAprobado] = useState<boolean>(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const [hablando, setHablando] = useState<boolean>(false);
  const [duracion, setDuracion] = useState<number | null>(null);
  const [vozDisponible, setVozDisponible] = useState<boolean>(true);
  const inicioAudio = useRef<number>(0);

  // Carga el diagnóstico del mes y arma la ficha y los tres formatos
  const cargar = useCallback(async (m: number, a: number) => {
    setCargando(true);
    setError(null);
    setAprobado(false);
    setDuracion(null);
    try {
      const res = await fetch(`/api/diagnostico?mes=${m}&anio=${a}`);
      const data = await res.json();
      if (!res.ok || !data.exito) throw new Error(data.mensaje || 'No se pudo leer el mes.');
      const t = data.diagnostico.totales;
      const f = construirFicha(t, m, a);
      const generados = generarTextos(f);
      setFicha(f);
      setOriginales(generados);
      setTextos(generados);
      setSinMovimientos(t.ingresos === 0 && t.gastos === 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar el mes.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar(mes, anio);
  }, [mes, anio, cargar]);

  useEffect(() => {
    setVozDisponible(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  // Punto de control: se recalcula cada vez que se edita un texto
  const consistencia = useMemo(
    () => (ficha && textos ? verificarConsistencia(ficha, textos) : null),
    [ficha, textos]
  );

  const editado = useMemo(
    () => !!(textos && originales && FORMATOS.some((f) => textos[f] !== originales[f])),
    [textos, originales]
  );

  const puedeAprobar = !!consistencia?.todoCoincide && revisadoPor.trim().length > 0 && !sinMovimientos;

  const actualizarTexto = (formato: ClaveFormato, valor: string) => {
    setTextos((prev) => (prev ? { ...prev, [formato]: valor } : prev));
    setAprobado(false);
  };

  const restablecer = () => {
    if (originales) setTextos(originales);
    setAprobado(false);
  };

  const escuchar = () => {
    if (!textos || !vozDisponible) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const locucion = new SpeechSynthesisUtterance(textos.guion);
    locucion.lang = 'es-CO';
    const vozEs = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('es'));
    if (vozEs) locucion.voice = vozEs;
    locucion.onstart = () => {
      inicioAudio.current = performance.now();
      setHablando(true);
    };
    locucion.onend = () => {
      setHablando(false);
      setDuracion(Math.round((performance.now() - inicioAudio.current) / 100) / 10);
    };
    locucion.onerror = () => setHablando(false);
    synth.speak(locucion);
  };

  const detener = () => {
    window.speechSynthesis.cancel();
    setHablando(false);
  };

  const copiar = async (texto: string, nombre: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso(`${nombre} copiado.`);
    } catch {
      setAviso('No se pudo copiar. Selecciona el texto y cópialo a mano.');
    }
    setTimeout(() => setAviso(null), 2500);
  };

  const celda = (dato: ClaveDato, formato: ClaveFormato) =>
    consistencia?.celdas.find((c) => c.dato === dato && c.formato === formato);

  const lineasTarjeta = (textos?.tarjeta || '').split('\n').filter((l) => l.trim().length > 0);
  const fechaHoy = new Date().toLocaleDateString('es-CO');

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ marginBottom: '0.35rem' }}>Compartir mi mes</h1>
        <p style={{ color: 'var(--color-texto-mutado)', margin: 0 }}>
          El mismo resumen en tres formatos: tarjeta, texto y audio. Los tres salen de una sola ficha y
          deben decir lo mismo.
        </p>
      </div>

      {/* Selector de período */}
      <div
        className="tarjeta"
        style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '1.5rem', padding: '1rem 1.25rem' }}
      >
        <label htmlFor="compartir-mes" className="sr-only">
          Seleccionar mes
        </label>
        <select
          id="compartir-mes"
          className="campo-select"
          value={mes}
          onChange={(e) => setMes(parseInt(e.target.value, 10))}
          style={{ width: 'auto', fontWeight: 600 }}
        >
          {NOMBRES_MESES.map((nombre, i) => (
            <option key={nombre} value={i + 1}>
              {capitalizar(nombre)}
            </option>
          ))}
        </select>
        <label htmlFor="compartir-anio" className="sr-only">
          Seleccionar año
        </label>
        <select
          id="compartir-anio"
          className="campo-select"
          value={anio}
          onChange={(e) => setAnio(parseInt(e.target.value, 10))}
          style={{ width: 'auto', fontWeight: 600 }}
        >
          <option value={2026}>2026</option>
          <option value={2025}>2025</option>
        </select>
        <span style={{ fontSize: '0.9rem', color: 'var(--color-texto-mutado)' }}>
          Solo salen los cinco totales del mes. Las descripciones de los movimientos no se comparten.
        </span>
      </div>

      {error && (
        <div className="alerta alerta-error" role="alert">
          <div className="alerta-contenido">{error}</div>
        </div>
      )}

      {aviso && (
        <div className="alerta alerta-info" role="status" aria-live="polite">
          <div className="alerta-contenido">{aviso}</div>
        </div>
      )}

      {cargando && <p>Cargando el mes…</p>}

      {!cargando && ficha && textos && consistencia && (
        <>
          {sinMovimientos && (
            <div className="alerta alerta-advertencia" role="status">
              <div className="alerta-contenido">
                <div className="alerta-titulo">Este mes no tiene movimientos aprobados</div>
                No hay nada que compartir todavía.{' '}
                <Link href="/importar">Importa y aprueba los movimientos del mes</Link> o elige otro mes.
              </div>
            </div>
          )}

          {/* 1. Ficha de hechos */}
          <section className="tarjeta tarjeta-destacada" style={{ marginBottom: '1.5rem' }} aria-labelledby="titulo-ficha">
            <h2 id="titulo-ficha" className="tarjeta-titulo" style={{ marginBottom: '0.25rem' }}>
              1. Ficha de hechos
            </h2>
            <p className="tarjeta-subtitulo" style={{ marginBottom: '0.75rem' }}>
              La única fuente. Lo que no está aquí no se afirma en ningún formato.
            </p>
            <div className="tabla-contenedor" style={{ marginBottom: 0 }}>
              <table className="tabla-accesible" aria-label="Ficha de hechos del mes">
                <thead>
                  <tr>
                    <th scope="col">Dato</th>
                    <th scope="col">Valor confirmado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Dato">{ETIQUETAS_DATO.mes}</td>
                    <td data-label="Valor"><strong>{capitalizar(ficha.etiquetaMes)}</strong></td>
                  </tr>
                  <tr>
                    <td data-label="Dato">{ETIQUETAS_DATO.ingresos}</td>
                    <td data-label="Valor"><strong>${formatearCifra(ficha.ingresos)}</strong></td>
                  </tr>
                  <tr>
                    <td data-label="Dato">{ETIQUETAS_DATO.gastos}</td>
                    <td data-label="Valor"><strong>${formatearCifra(ficha.gastos)}</strong></td>
                  </tr>
                  <tr>
                    <td data-label="Dato">{ETIQUETAS_DATO.saldoLibre}</td>
                    <td data-label="Valor"><strong>${formatearCifra(ficha.saldoLibre)}</strong></td>
                  </tr>
                  <tr>
                    <td data-label="Dato">{ETIQUETAS_DATO.colchon}</td>
                    <td data-label="Valor"><strong>${formatearCifra(ficha.colchonMes)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid-dos-columnas" style={{ marginBottom: '1.5rem' }}>
            {/* 2. Tarjeta visual */}
            <section className="tarjeta" aria-labelledby="titulo-tarjeta">
              <h2 id="titulo-tarjeta" className="tarjeta-titulo" style={{ marginBottom: '0.25rem' }}>
                2. Tarjeta visual
              </h2>
              <p className="tarjeta-subtitulo" style={{ marginBottom: '0.75rem' }}>
                Las cifras son texto de la página, no una imagen: se pueden leer, copiar y comprobar.
              </p>

              <div
                id="tarjeta-compartir"
                role="img"
                aria-label={textos.textoAlternativo}
                style={{
                  maxWidth: '340px',
                  margin: '0 auto 1rem',
                  borderRadius: '18px',
                  padding: '1.5rem 1.4rem',
                  color: '#ffffff',
                  background: 'linear-gradient(160deg, #0f766e 0%, #0d9488 55%, #14b8a6 100%)',
                  boxShadow: '0 10px 25px rgba(15, 118, 110, 0.35)',
                }}
              >
                <div style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', opacity: 0.9 }}>
                  FINANZAS CLARAS
                </div>
                {lineasTarjeta.map((linea, i) => {
                  const partes = linea.split(':');
                  const etiqueta = partes[0];
                  const valor = partes.slice(1).join(':').trim();
                  if (i === 0) {
                    return (
                      <div key={i} style={{ fontSize: '1.35rem', fontWeight: 800, margin: '0.35rem 0 1rem', lineHeight: 1.2 }}>
                        {valor ? capitalizar(valor) : linea}
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, opacity: 0.9 }}>{valor ? etiqueta : ''}</div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: '0.75rem',
                        padding: '0.55rem 0',
                        borderTop: '1px solid rgba(255,255,255,0.3)',
                      }}
                    >
                      <span style={{ fontSize: '0.95rem' }}>{etiqueta}</span>
                      <strong style={{ fontSize: '1.2rem', whiteSpace: 'nowrap' }}>{valor}</strong>
                    </div>
                  );
                })}
                <div
                  style={{
                    marginTop: '1rem',
                    fontSize: '0.72rem',
                    backgroundColor: 'rgba(0,0,0,0.25)',
                    borderRadius: '8px',
                    padding: '0.4rem 0.6rem',
                    lineHeight: 1.35,
                  }}
                >
                  {ETIQUETA_PROCEDENCIA}
                </div>
              </div>

              <div className="campo-grupo" style={{ flexDirection: 'column', gap: '0.35rem' }}>
                <label htmlFor="texto-tarjeta" className="campo-etiqueta">
                  Texto de la tarjeta (editable)
                </label>
                <textarea
                  id="texto-tarjeta"
                  className="campo-textarea"
                  rows={5}
                  value={textos.tarjeta}
                  onChange={(e) => actualizarTexto('tarjeta', e.target.value)}
                />
              </div>
            </section>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* 3. Texto alternativo */}
              <section className="tarjeta" aria-labelledby="titulo-alt">
                <h2 id="titulo-alt" className="tarjeta-titulo" style={{ marginBottom: '0.25rem' }}>
                  3. Texto alternativo
                </h2>
                <p className="tarjeta-subtitulo" style={{ marginBottom: '0.75rem' }}>
                  Lo que recibe quien no puede ver la tarjeta. Sin describir adornos.
                </p>
                <label htmlFor="texto-alt" className="sr-only">
                  Texto alternativo de la tarjeta
                </label>
                <textarea
                  id="texto-alt"
                  className="campo-textarea"
                  rows={4}
                  value={textos.textoAlternativo}
                  onChange={(e) => actualizarTexto('textoAlternativo', e.target.value)}
                />
              </section>

              {/* 4. Guion de audio */}
              <section className="tarjeta" aria-labelledby="titulo-guion">
                <h2 id="titulo-guion" className="tarjeta-titulo" style={{ marginBottom: '0.25rem' }}>
                  4. Guion de audio
                </h2>
                <p className="tarjeta-subtitulo" style={{ marginBottom: '0.75rem' }}>
                  El guion queda a la vista como transcripción. La voz es sintética, del navegador: no imita a
                  ninguna persona.
                </p>
                <label htmlFor="texto-guion" className="sr-only">
                  Guion de audio
                </label>
                <textarea
                  id="texto-guion"
                  className="campo-textarea"
                  rows={5}
                  value={textos.guion}
                  onChange={(e) => actualizarTexto('guion', e.target.value)}
                />
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                  {!hablando ? (
                    <button type="button" className="btn btn-primario" onClick={escuchar} disabled={!vozDisponible}>
                      <span aria-hidden="true">▶</span> Escuchar
                    </button>
                  ) : (
                    <button type="button" className="btn btn-secundario" onClick={detener}>
                      <span aria-hidden="true">■</span> Detener
                    </button>
                  )}
                  <span role="status" aria-live="polite" style={{ fontSize: '0.95rem' }}>
                    {hablando && 'Reproduciendo…'}
                    {!hablando && duracion === null && `Objetivo: unos ${OBJETIVO_SEGUNDOS} segundos. Se mide al escuchar.`}
                    {!hablando && duracion !== null && (
                      <>
                        Duración medida: <strong>{duracion.toLocaleString('es-CO')} s</strong>{' '}
                        <span className={`badge ${duracion <= OBJETIVO_SEGUNDOS + 2 ? 'badge-exito' : 'badge-alerta'}`}>
                          {duracion <= OBJETIVO_SEGUNDOS + 2 ? 'Dentro del objetivo' : 'Más largo que el objetivo'}
                        </span>
                      </>
                    )}
                  </span>
                </div>
                {!vozDisponible && (
                  <p className="campo-ayuda" style={{ marginTop: '0.5rem' }}>
                    Este navegador no tiene voz sintética. Lee el guion en voz alta y cronométralo.
                  </p>
                )}
              </section>
            </div>
          </div>

          {/* 5. Panel de consistencia */}
          <section className="tarjeta" style={{ marginBottom: '1.5rem' }} aria-labelledby="titulo-consistencia">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h2 id="titulo-consistencia" className="tarjeta-titulo" style={{ margin: 0 }}>
                5. Panel de consistencia
              </h2>
              <span className={`badge ${consistencia.todoCoincide ? 'badge-exito' : 'badge-error'}`} role="status" aria-live="polite">
                {consistencia.todoCoincide ? 'Los tres formatos dicen lo mismo' : 'Hay diferencias con la ficha'}
              </span>
            </div>
            <p className="tarjeta-subtitulo" style={{ margin: '0.25rem 0 0.75rem' }}>
              Cinco datos por tres formatos. Se recalcula cada vez que editas un texto.
            </p>
            <div className="tabla-contenedor" style={{ marginBottom: '0.75rem' }}>
              <table className="tabla-accesible" aria-label="Comparación de cada formato contra la ficha">
                <thead>
                  <tr>
                    <th scope="col">Dato</th>
                    <th scope="col">En la ficha</th>
                    {FORMATOS.map((f) => (
                      <th scope="col" key={f}>
                        {ETIQUETAS_FORMATO[f]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DATOS.map((d) => (
                    <tr key={d}>
                      <td data-label="Dato">
                        <strong>{ETIQUETAS_DATO[d]}</strong>
                      </td>
                      <td data-label="En la ficha">{celda(d, 'tarjeta')?.esperado}</td>
                      {FORMATOS.map((f) => {
                        const c = celda(d, f);
                        return (
                          <td key={f} data-label={ETIQUETAS_FORMATO[f]}>
                            <span className={`badge ${c?.coincide ? 'badge-exito' : 'badge-error'}`}>
                              {c?.coincide ? '✓ Coincide' : '✕ No coincide'}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {FORMATOS.filter((f) => consistencia.cifrasAjenas[f].length > 0).map((f) => (
              <div className="alerta alerta-error" role="alert" key={f}>
                <div className="alerta-contenido">
                  <div className="alerta-titulo">{ETIQUETAS_FORMATO[f]}: hay cifras que no están en la ficha</div>
                  {consistencia.cifrasAjenas[f].map((n) => `$${formatearCifra(n)}`).join(', ')}. Lo que no está en
                  la ficha no se afirma.
                </div>
              </div>
            ))}
            {editado && (
              <button type="button" className="btn btn-secundario btn-sm" onClick={restablecer}>
                Volver a los textos generados
              </button>
            )}
          </section>

          {/* 6. Procedencia y aprobación */}
          <section className="tarjeta" style={{ marginBottom: '1.5rem' }} aria-labelledby="titulo-procedencia">
            <h2 id="titulo-procedencia" className="tarjeta-titulo" style={{ marginBottom: '0.25rem' }}>
              6. Procedencia y aprobación
            </h2>
            <p className="tarjeta-subtitulo" style={{ marginBottom: '0.75rem' }}>
              Queda dicho cómo se hizo la pieza y quién la revisó.
            </p>
            <ul style={{ margin: '0 0 1rem 1.25rem', lineHeight: 1.7 }}>
              <li>
                <strong>Generado por:</strong> la app, a partir de los movimientos aprobados de {ficha.etiquetaMes}.
              </li>
              <li>
                <strong>Editado por una persona:</strong> {editado ? 'sí' : 'no'}
              </li>
              <li>
                <strong>Audio:</strong> voz sintética del navegador
                {duracion !== null ? `, ${duracion.toLocaleString('es-CO')} s medidos en una reproducción` : ', duración sin medir'}
              </li>
              <li>
                <strong>Fecha de revisión:</strong> {fechaHoy}
              </li>
            </ul>
            <div className="campo-grupo" style={{ flexDirection: 'column', gap: '0.35rem', maxWidth: '320px', marginBottom: '1rem' }}>
              <label htmlFor="revisado-por" className="campo-etiqueta">
                Revisado por (solo iniciales)
              </label>
              <input
                id="revisado-por"
                type="text"
                className="campo-control"
                maxLength={5}
                placeholder="Ej. OG"
                value={revisadoPor}
                onChange={(e) => {
                  setRevisadoPor(e.target.value.toUpperCase());
                  setAprobado(false);
                }}
              />
              <span className="campo-ayuda">La app no guarda nombres completos.</span>
            </div>

            {!puedeAprobar && !aprobado && (
              <div className="alerta alerta-advertencia" role="status">
                <div className="alerta-contenido">
                  <div className="alerta-titulo">Aprobación bloqueada</div>
                  {sinMovimientos
                    ? 'Este mes no tiene movimientos aprobados.'
                    : !consistencia.todoCoincide
                      ? 'Algún formato no dice lo mismo que la ficha. Corrígelo antes de compartir.'
                      : 'Falta escribir quién revisó.'}
                </div>
              </div>
            )}

            <button
              type="button"
              className="btn btn-primario btn-lg"
              disabled={!puedeAprobar || aprobado}
              onClick={() => setAprobado(true)}
            >
              <span aria-hidden="true">✓</span> Aprobar para compartir
            </button>

            {aprobado && (
              <div className="alerta alerta-info" role="status" aria-live="polite" style={{ marginTop: '1rem' }}>
                <div className="alerta-contenido">
                  <div className="alerta-titulo">Aprobado por {revisadoPor} el {fechaHoy}</div>
                  <p style={{ margin: '0.25rem 0 0.75rem' }}>
                    La app no publica nada. Tú decides dónde lo compartes.
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secundario btn-sm" onClick={() => copiar(textos.tarjeta + '\n' + ETIQUETA_PROCEDENCIA, 'Texto de la tarjeta')}>
                      Copiar texto de la tarjeta
                    </button>
                    <button type="button" className="btn btn-secundario btn-sm" onClick={() => copiar(textos.textoAlternativo, 'Texto alternativo')}>
                      Copiar texto alternativo
                    </button>
                    <button type="button" className="btn btn-secundario btn-sm" onClick={() => copiar(textos.guion, 'Guion')}>
                      Copiar guion
                    </button>
                    <button type="button" className="btn btn-secundario btn-sm" onClick={() => window.print()}>
                      Imprimir tarjeta
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
