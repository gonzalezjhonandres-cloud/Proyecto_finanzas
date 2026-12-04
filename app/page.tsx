'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface EntidadMovimiento {
  id: string;
  fecha: string;
  tipo: 'INGRESO' | 'GASTO';
  categoria: string;
  subcategoria: string | null;
  monto: number;
  descripcion: string;
}

interface MetricaColchon {
  montoAcumulado: number;
  mesesCobertura: number | null;
  escala: string;
  comunicacion: {
    titulo: string;
    mensaje: string;
  };
}

interface ResultadoDiagnostico {
  estado: string;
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

const NOMBRES_MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function formatearMoneda(monto: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(monto);
}

export default function MiMesPage() {
  const [mes, setMes] = useState<number>(11); // Noviembre por defecto en demo
  const [anio, setAnio] = useState<number>(2026);

  const [movimientos, setMovimientos] = useState<EntidadMovimiento[]>([]);
  const [diagnostico, setDiagnostico] = useState<ResultadoDiagnostico | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [notificacion, setNotificacion] = useState<string | null>(null);

  const cargarDatos = useCallback(async (m: number, a: number) => {
    setCargando(true);
    setErrorCarga(null);

    try {
      // 1. Obtener diagnóstico del período
      const resDiag = await fetch(`/api/diagnostico?mes=${m}&anio=${a}`);
      const dataDiag = await resDiag.json();

      // 2. Obtener movimientos del período
      const resMovs = await fetch(`/api/movimientos?mes=${m}&anio=${a}`);
      const dataMovs = await resMovs.json();

      if (dataDiag.exito && dataDiag.diagnostico) {
        setDiagnostico(dataDiag.diagnostico);
      } else {
        setErrorCarga('No se pudo obtener el diagnóstico del período seleccionado.');
      }

      if (dataMovs.exito && Array.isArray(dataMovs.movimientos)) {
        setMovimientos(dataMovs.movimientos);
      } else {
        setMovimientos([]);
      }
    } catch (err) {
      setErrorCarga('Error de comunicación con el servidor local.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos(mes, anio);
  }, [mes, anio, cargarDatos]);

  const handleEliminarMovimiento = async (id: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar el movimiento "${id}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/movimientos?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (res.ok && data.exito) {
        setNotificacion(`Movimiento "${id}" eliminado exitosamente.`);
        setTimeout(() => setNotificacion(null), 4000);
        // Recargar datos actualizados
        cargarDatos(mes, anio);
      } else {
        alert(data.mensaje || 'No se pudo eliminar el movimiento.');
      }
    } catch (err) {
      alert('Error de red al intentar eliminar el movimiento.');
    }
  };

  const handleSincronizarMesActual = () => {
    setMes(11);
    setAnio(2026);
  };

  const badgeEstadoDiagnostico = (estado: string) => {
    switch (estado) {
      case 'SALUDABLE_EQUILIBRADO':
        return <span className="badge badge-exito">Saludable / Equilibrado</span>;
      case 'DESBALANCE_GASTOS':
        return <span className="badge badge-alerta">Desbalance de Gastos</span>;
      case 'ALERTA_DEFICIT':
        return <span className="badge badge-error">Alerta de Déficit</span>;
      case 'PENDIENTE':
      default:
        return <span className="badge badge-neutro">Diagnóstico Pendiente</span>;
    }
  };

  const badgeCategoria = (cat: string) => {
    switch (cat) {
      case 'ESENCIALES':
        return <span className="badge badge-cat-esenciales">Esenciales</span>;
      case 'AHORRO_INVERSION':
        return <span className="badge badge-cat-ahorro">Ahorro e Inversión</span>;
      case 'DISFRUTE':
        return <span className="badge badge-cat-disfrute">Disfrute</span>;
      case 'IMPREVISTOS':
        return <span className="badge badge-cat-imprevistos">Imprevistos</span>;
      case 'INGRESO':
        return <span className="badge badge-cat-ingreso">Ingreso</span>;
      default:
        return <span className="badge badge-neutro">{cat}</span>;
    }
  };

  return (
    <div>
      {/* Barra superior de encabezado y selector de período */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.75rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Mi mes: Tablero Financiero</h1>
          <p style={{ color: 'var(--color-texto-secundario)', marginTop: '0.2rem' }}>
            Monitorea el balance entre ingresos, gastos, colchón y distribución 50/30/20.
          </p>
        </div>

        {/* Selector de Mes y Año */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            backgroundColor: 'var(--color-superficie)',
            padding: '0.5rem 0.85rem',
            borderRadius: 'var(--radio-md)',
            border: '1px solid var(--color-borde)',
            boxShadow: 'var(--sombra-sm)',
            flexWrap: 'wrap',
          }}
          role="region"
          aria-label="Selector de período de consulta"
        >
          <label htmlFor="selector-mes" className="sr-only">
            Seleccionar mes
          </label>
          <select
            id="selector-mes"
            className="campo-select"
            value={mes}
            onChange={(e) => setMes(parseInt(e.target.value, 10))}
            style={{ width: 'auto', padding: '0.4rem 0.65rem', fontWeight: 600 }}
          >
            {NOMBRES_MESES.map((nombre, i) => (
              <option key={i + 1} value={i + 1}>
                {nombre}
              </option>
            ))}
          </select>

          <label htmlFor="selector-anio" className="sr-only">
            Seleccionar año
          </label>
          <select
            id="selector-anio"
            className="campo-select"
            value={anio}
            onChange={(e) => setAnio(parseInt(e.target.value, 10))}
            style={{ width: 'auto', padding: '0.4rem 0.65rem', fontWeight: 600 }}
          >
            <option value={2026}>2026</option>
            <option value={2025}>2025</option>
          </select>

          <button
            type="button"
            className="btn btn-secundario btn-sm"
            onClick={handleSincronizarMesActual}
            title="Volver al período de demostración (Noviembre 2026)"
          >
            Mes demo
          </button>

          <Link href="/importar" className="btn btn-primario btn-sm">
            <span aria-hidden="true">+</span> Importar movimientos
          </Link>
        </div>
      </div>

      {/* Notificación tras eliminar */}
      {notificacion && (
        <div className="alerta alerta-info" role="status" aria-live="polite">
          <span className="alerta-icono" aria-hidden="true">
            ℹ️
          </span>
          <div className="alerta-contenido">
            <p>{notificacion}</p>
          </div>
        </div>
      )}

      {errorCarga && (
        <div className="alerta alerta-error" role="alert">
          <span className="alerta-icono" aria-hidden="true">
            ⚠️
          </span>
          <div className="alerta-contenido">
            <p>{errorCarga}</p>
          </div>
        </div>
      )}

      {cargando ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <p style={{ fontSize: '1.1rem', color: 'var(--color-texto-mutado)' }}>
            Cargando la información financiera de {NOMBRES_MESES[mes - 1]} de {anio}...
          </p>
        </div>
      ) : (
        <>
          {/* TARJETAS DE RESUMEN (KPIS: Ingresos, Gastos, Saldo Libre) */}
          <div className="grid-resumen" role="region" aria-label="Indicadores clave de resumen del mes">
            {/* Total Ingresos */}
            <div className="tarjeta" style={{ borderTop: '4px solid #10b981' }}>
              <div className="tarjeta-subtitulo">Total Ingresos del Mes</div>
              <div
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  color: '#047857',
                  marginTop: '0.25rem',
                }}
              >
                {formatearMoneda(diagnostico?.totales.ingresos || 0)}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-texto-mutado)', marginTop: '0.35rem' }}>
                Entradas registradas en el período
              </div>
            </div>

            {/* Total Gastos */}
            <div className="tarjeta" style={{ borderTop: '4px solid #64748b' }}>
              <div className="tarjeta-subtitulo">Total Gastos del Mes</div>
              <div
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  color: 'var(--color-texto-primario)',
                  marginTop: '0.25rem',
                }}
              >
                {formatearMoneda(diagnostico?.totales.gastos || 0)}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-texto-mutado)', marginTop: '0.35rem' }}>
                Esenciales + Disfrute + Ahorro + Imprevistos
              </div>
            </div>

            {/* Saldo Libre Disponible */}
            <div
              className="tarjeta"
              style={{
                borderTop: `4px solid ${
                  (diagnostico?.totales.saldoLibre || 0) >= 0 ? '#0d9488' : '#ef4444'
                }`,
                backgroundColor:
                  (diagnostico?.totales.saldoLibre || 0) < 0 ? '#fef2f2' : 'var(--color-superficie)',
              }}
            >
              <div className="tarjeta-subtitulo">Saldo Libre Disponible</div>
              <div
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  color: (diagnostico?.totales.saldoLibre || 0) >= 0 ? '#0f766e' : '#b91c1c',
                  marginTop: '0.25rem',
                }}
              >
                {formatearMoneda(diagnostico?.totales.saldoLibre || 0)}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-texto-mutado)', marginTop: '0.35rem' }}>
                {(diagnostico?.totales.saldoLibre || 0) >= 0
                  ? 'Margen disponible al cierre'
                  : 'Déficit del mes (gastos superan ingresos)'}
              </div>
            </div>
          </div>

          {/* TOTALES POR CATEGORÍA (Esenciales, Disfrute, Imprevistos, Ahorro Total) */}
          <div className="tarjeta" style={{ marginBottom: '1.5rem' }}>
            <h2 className="tarjeta-titulo" style={{ marginBottom: '1rem' }}>
              Distribución por Categorías
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
              }}
            >
              {/* Esenciales */}
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: 'var(--cat-esenciales-bg)',
                  borderRadius: 'var(--radio-md)',
                  border: '1px solid #bfdbfe',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--cat-esenciales)', fontSize: '0.95rem' }}>
                  Esenciales
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, margin: '0.25rem 0' }}>
                  {formatearMoneda(diagnostico?.totales.esenciales || 0)}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-texto-secundario)' }}>
                  {diagnostico?.porcentajes.esenciales !== null
                    ? `${diagnostico?.porcentajes.esenciales}% del ingreso (meta: ≤50%)`
                    : 'Sin porcentaje'}
                </div>
              </div>

              {/* Disfrute */}
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: 'var(--cat-disfrute-bg)',
                  borderRadius: 'var(--radio-md)',
                  border: '1px solid #ddd6fe',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--cat-disfrute)', fontSize: '0.95rem' }}>
                  Disfrute y bienestar
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, margin: '0.25rem 0' }}>
                  {formatearMoneda(diagnostico?.totales.disfrute || 0)}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-texto-secundario)' }}>
                  {diagnostico?.porcentajes.disfrute !== null
                    ? `${diagnostico?.porcentajes.disfrute}% del ingreso (meta: ≤30%)`
                    : 'Sin porcentaje'}
                </div>
              </div>

              {/* Ahorro e Inversión Total */}
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: 'var(--cat-ahorro-bg)',
                  borderRadius: 'var(--radio-md)',
                  border: '1px solid #a7f3d0',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--cat-ahorro)', fontSize: '0.95rem' }}>
                  Ahorro e Inversión Total
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, margin: '0.25rem 0' }}>
                  {formatearMoneda(diagnostico?.totales.ahorroInversion || 0)}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-texto-secundario)' }}>
                  {diagnostico?.porcentajes.ahorroInversion !== null
                    ? `${diagnostico?.porcentajes.ahorroInversion}% del ingreso (meta: ≥20%)`
                    : 'Sin porcentaje'}
                </div>
                <div
                  style={{
                    fontSize: '0.78rem',
                    color: '#065f46',
                    marginTop: '0.35rem',
                    borderTop: '1px dashed #6ee7b7',
                    paddingTop: '0.3rem',
                  }}
                >
                  Colchón: {formatearMoneda(diagnostico?.totales.ahorroColchonMes || 0)} | Metas:{' '}
                  {formatearMoneda(diagnostico?.totales.ahorroMetasMes || 0)}
                </div>
              </div>

              {/* Imprevistos */}
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: 'var(--cat-imprevistos-bg)',
                  borderRadius: 'var(--radio-md)',
                  border: '1px solid #fde68a',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--cat-imprevistos)', fontSize: '0.95rem' }}>
                  Imprevistos
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, margin: '0.25rem 0' }}>
                  {formatearMoneda(diagnostico?.totales.imprevistos || 0)}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-texto-secundario)' }}>
                  {diagnostico?.porcentajes.imprevistos !== null
                    ? `${diagnostico?.porcentajes.imprevistos}% del ingreso`
                    : 'Sin imprevistos'}
                </div>
              </div>
            </div>
          </div>

          {/* SECCIÓN A DOS COLUMNAS: COLCHÓN Y DIAGNÓSTICO 50/30/20 */}
          <div className="grid-dos-columnas" style={{ marginBottom: '1.75rem' }}>
            {/* TARJETA DESTACADA DEL COLCHÓN (FONDO DE EMERGENCIA) */}
            <div className="tarjeta tarjeta-destacada" role="region" aria-label="Tarjeta de resiliencia del Colchón">
              <div className="tarjeta-header">
                <div>
                  <h2 className="tarjeta-titulo">Colchón de Tranquilidad</h2>
                  <span className="tarjeta-subtitulo">Fondo de reserva frente a imprevistos</span>
                </div>
                <span className="badge badge-cat-ahorro">Resiliencia</span>
              </div>

              {/* Medidor destacado de cobertura */}
              <div className="colchon-medidor">
                <span className="colchon-numero">
                  {diagnostico?.colchon.mesesCobertura !== null
                    ? `${diagnostico?.colchon.mesesCobertura} meses`
                    : 'Sin estimación'}
                </span>
                <span className="colchon-etiqueta">de cobertura</span>
              </div>

              {/* Barra referencial accesible */}
              <div
                style={{ margin: '0.75rem 0' }}
                aria-label={`Nivel de cobertura del colchón: ${diagnostico?.colchon.mesesCobertura ?? 0} meses`}
              >
                <div className="barra-progreso-contenedor" role="progressbar" aria-valuenow={Math.min((diagnostico?.colchon.mesesCobertura || 0) * 16.6, 100)} aria-valuemin={0} aria-valuemax={100}>
                  <div
                    className="barra-progreso-segmento"
                    style={{
                      width: `${Math.min(
                        Math.max(((diagnostico?.colchon.mesesCobertura || 0) / 6) * 100, 3),
                        100
                      )}%`,
                      backgroundColor:
                        (diagnostico?.colchon.mesesCobertura || 0) >= 3
                          ? '#059669'
                          : (diagnostico?.colchon.mesesCobertura || 0) >= 1
                          ? '#0d9488'
                          : '#14b8a6',
                    }}
                  />
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    color: 'var(--color-texto-mutado)',
                  }}
                >
                  <span>0m (Inicio)</span>
                  <span>1m (Básico)</span>
                  <span>3m (Recomendado)</span>
                  <span>6m+ (Solidez)</span>
                </div>
              </div>

              {/* Monto acumulado */}
              <div
                style={{
                  padding: '0.65rem 0.85rem',
                  backgroundColor: 'var(--color-fondo)',
                  borderRadius: 'var(--radio-md)',
                  marginBottom: '1rem',
                  fontSize: '0.9rem',
                }}
              >
                Monto acumulado histórico en colchón:{' '}
                <strong>{formatearMoneda(diagnostico?.colchon.montoAcumulado || 0)}</strong>
              </div>

              {/* Texto empático sin juzgar */}
              <div
                style={{
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  borderRadius: 'var(--radio-md)',
                  padding: '0.85rem 1rem',
                  fontSize: '0.92rem',
                  lineHeight: 1.45,
                  color: '#065f46',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>
                  {diagnostico?.colchon.comunicacion.titulo}
                </div>
                <p>{diagnostico?.colchon.comunicacion.mensaje}</p>
              </div>
            </div>

            {/* TARJETA DE DIAGNÓSTICO 50/30/20 */}
            <div className="tarjeta" role="region" aria-label="Tarjeta de Diagnóstico 50/30/20">
              <div className="tarjeta-header">
                <div>
                  <h2 className="tarjeta-titulo">Diagnóstico 50 / 30 / 20</h2>
                  <span className="tarjeta-subtitulo">Evaluación referencial del mes</span>
                </div>
                {badgeEstadoDiagnostico(diagnostico?.estado || 'PENDIENTE')}
              </div>

              {/* Barras de comparación */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', margin: '1rem 0' }}>
                {/* Esenciales */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span>Esenciales (básicos y deudas)</span>
                    <strong>
                      {diagnostico?.porcentajes.esenciales !== null
                        ? `${diagnostico?.porcentajes.esenciales}%`
                        : '0%'}{' '}
                      / Meta: ≤50%
                    </strong>
                  </div>
                  <div className="barra-progreso-contenedor">
                    <div
                      className="barra-progreso-segmento"
                      style={{
                        width: `${Math.min(diagnostico?.porcentajes.esenciales || 0, 100)}%`,
                        backgroundColor:
                          (diagnostico?.porcentajes.esenciales || 0) > 50 ? '#f59e0b' : '#2563eb',
                      }}
                    />
                  </div>
                </div>

                {/* Disfrute */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span>Disfrute y bienestar</span>
                    <strong>
                      {diagnostico?.porcentajes.disfrute !== null
                        ? `${diagnostico?.porcentajes.disfrute}%`
                        : '0%'}{' '}
                      / Meta: ≤30%
                    </strong>
                  </div>
                  <div className="barra-progreso-contenedor">
                    <div
                      className="barra-progreso-segmento"
                      style={{
                        width: `${Math.min(diagnostico?.porcentajes.disfrute || 0, 100)}%`,
                        backgroundColor:
                          (diagnostico?.porcentajes.disfrute || 0) > 30 ? '#f59e0b' : '#7c3aed',
                      }}
                    />
                  </div>
                </div>

                {/* Ahorro */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span>Ahorro e Inversión Total</span>
                    <strong>
                      {diagnostico?.porcentajes.ahorroInversion !== null
                        ? `${diagnostico?.porcentajes.ahorroInversion}%`
                        : '0%'}{' '}
                      / Meta: ≥20%
                    </strong>
                  </div>
                  <div className="barra-progreso-contenedor">
                    <div
                      className="barra-progreso-segmento"
                      style={{
                        width: `${Math.min(diagnostico?.porcentajes.ahorroInversion || 0, 100)}%`,
                        backgroundColor: '#059669',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Mensaje de orientación empática */}
              <div
                style={{
                  backgroundColor: 'var(--color-fondo)',
                  border: '1px solid var(--color-borde)',
                  borderRadius: 'var(--radio-md)',
                  padding: '0.85rem 1rem',
                  fontSize: '0.92rem',
                  lineHeight: 1.45,
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--color-texto-primario)', marginBottom: '0.25rem' }}>
                  {diagnostico?.comunicacion.titulo}
                </div>
                <p style={{ color: 'var(--color-texto-secundario)' }}>
                  {diagnostico?.comunicacion.mensajePrincipal}
                </p>

                {diagnostico?.comunicacion.observaciones &&
                  diagnostico.comunicacion.observaciones.length > 0 && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--color-texto-mutado)' }}>
                      {diagnostico.comunicacion.observaciones.map((obs, i) => (
                        <p key={i}>• {obs}</p>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          </div>

          {/* TABLA DE MOVIMIENTOS REGISTRADOS EN EL MES */}
          <div className="tarjeta" style={{ marginBottom: '1.75rem' }}>
            <div className="tarjeta-header">
              <div>
                <h2 className="tarjeta-titulo">
                  Movimientos de {NOMBRES_MESES[mes - 1]} ({movimientos.length})
                </h2>
                <p className="tarjeta-subtitulo">
                  Historial de ingresos y gastos aprobados y guardados en tu dispositivo.
                </p>
              </div>

              <Link href="/importar" className="btn btn-secundario btn-sm">
                + Importar más movimientos
              </Link>
            </div>

            {movimientos.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '2.5rem 1rem',
                  backgroundColor: 'var(--color-fondo)',
                  borderRadius: 'var(--radio-md)',
                }}
              >
                <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--color-texto-secundario)' }}>
                  No tienes movimientos registrados en {NOMBRES_MESES[mes - 1]} de {anio}.
                </p>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-texto-mutado)', margin: '0.5rem 0 1.25rem 0' }}>
                  Importa tus movimientos desde un extracto bancario para obtener tu diagnóstico de salud financiera.
                </p>
                <Link href="/importar" className="btn btn-primario">
                  Importar movimientos ahora
                </Link>
              </div>
            ) : (
              <div className="tabla-contenedor">
                <table className="tabla-accesible" aria-label={`Movimientos registrados en ${NOMBRES_MESES[mes - 1]}`}>
                  <thead>
                    <tr>
                      <th scope="col">ID</th>
                      <th scope="col">Fecha</th>
                      <th scope="col">Descripción</th>
                      <th scope="col">Tipo</th>
                      <th scope="col">Categoría</th>
                      <th scope="col">Subcategoría</th>
                      <th scope="col" style={{ textAlign: 'right' }}>
                        Monto ($)
                      </th>
                      <th scope="col" style={{ width: '80px', textAlign: 'center' }}>
                        Acción
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {movimientos.map((mov) => (
                      <tr key={mov.id}>
                        <td data-label="ID">
                          <span className="id-tag">{mov.id}</span>
                        </td>
                        <td data-label="Fecha">
                          <span style={{ fontSize: '0.85rem' }}>{mov.fecha}</span>
                        </td>
                        <td data-label="Descripción">
                          <span style={{ fontWeight: 500 }}>{mov.descripcion}</span>
                        </td>
                        <td data-label="Tipo">
                          <span
                            className={`badge ${
                              mov.tipo === 'INGRESO' ? 'badge-cat-ingreso' : 'badge-neutro'
                            }`}
                          >
                            {mov.tipo}
                          </span>
                        </td>
                        <td data-label="Categoría">{badgeCategoria(mov.categoria)}</td>
                        <td data-label="Subcategoría">
                          <span style={{ fontSize: '0.85rem', color: 'var(--color-texto-secundario)' }}>
                            {mov.subcategoria || '—'}
                          </span>
                        </td>
                        <td data-label="Monto" style={{ textAlign: 'right', fontWeight: 700 }}>
                          <span style={{ color: mov.tipo === 'INGRESO' ? '#047857' : 'inherit' }}>
                            {mov.tipo === 'INGRESO' ? '+' : '-'} {formatearMoneda(mov.monto)}
                          </span>
                        </td>
                        <td data-label="Acción" style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-peligro btn-sm"
                            onClick={() => handleEliminarMovimiento(mov.id)}
                            aria-label={`Eliminar movimiento ${mov.id}`}
                            title="Eliminar este movimiento"
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* LEYENDA LEGAL OBLIGATORIA PERMANENTE VISIBLE */}
      <div
        style={{
          textAlign: 'center',
          padding: '1.25rem',
          backgroundColor: 'var(--color-superficie)',
          border: '1px solid var(--color-borde)',
          borderRadius: 'var(--radio-md)',
          fontSize: '0.92rem',
          color: 'var(--color-texto-mutado)',
        }}
      >
        <span aria-hidden="true" style={{ marginRight: '0.4rem' }}>
          ⚖️
        </span>
        <strong>Aviso permanente:</strong> Orientación general, no asesoría financiera. Las
        decisiones son tuyas.
      </div>
    </div>
  );
}
