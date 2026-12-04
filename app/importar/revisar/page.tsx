'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

// Tipos para la revisión
type TipoMovimiento = 'INGRESO' | 'GASTO';
type CategoriaMovimiento =
  | 'INGRESO'
  | 'ESENCIALES'
  | 'AHORRO_INVERSION'
  | 'DISFRUTE'
  | 'IMPREVISTOS';
type SubcategoriaMovimiento =
  | 'COLCHON'
  | 'METAS_INVERSION'
  | 'SALUD'
  | 'VIVIENDA'
  | 'MERCADO'
  | 'TRANSPORTE'
  | 'SERVICIOS'
  | 'DEUDAS';

interface MovimientoRevision {
  id: string;
  fecha: string;
  descripcion: string;
  monto: number;
  tipo: TipoMovimiento;
  categoria: CategoriaMovimiento | 'PENDIENTE';
  subcategoria: SubcategoriaMovimiento | null;
  palabraDetonante: string | null;
  estadoClasificacion: 'CLASIFICADO' | 'PENDIENTE';
  contieneMascara?: boolean;
}

interface MetadatosDeclarados {
  cantidadMovimientos: number;
  totalIngresos: number;
  totalGastos: number;
}

function formatearMoneda(monto: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(monto);
}

export default function RevisarPage() {
  const router = useRouter();

  // Estados de los datos en revisión
  const [movimientos, setMovimientos] = useState<MovimientoRevision[]>([]);
  const [declarados, setDeclarados] = useState<MetadatosDeclarados>({
    cantidadMovimientos: 0,
    totalIngresos: 0,
    totalGastos: 0,
  });

  const [idResaltado, setIdResaltado] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [mensajeErrorGuardado, setMensajeErrorGuardado] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [cargado, setCargado] = useState(false);

  // Carga inicial desde sessionStorage o datos predeterminados de prueba
  useEffect(() => {
    try {
      const guardado = sessionStorage.getItem('finanzas_claras_revision');
      if (guardado) {
        const parsed = JSON.parse(guardado);
        if (parsed.movimientos && parsed.declarados) {
          setMovimientos(parsed.movimientos);
          setDeclarados(parsed.declarados);
          setCargado(true);
          return;
        }
      }
    } catch (e) {
      console.warn('No se pudo leer sessionStorage', e);
    }

    // Datos ficticios por defecto si se accede directamente a la ruta
    const datosPorDefecto: MovimientoRevision[] = [
      {
        id: 'MOV-101',
        fecha: '2026-11-01',
        descripcion: 'Pago quincena nómina principal cuenta ***',
        monto: 3800000,
        tipo: 'INGRESO',
        categoria: 'INGRESO',
        subcategoria: null,
        palabraDetonante: 'nómina',
        estadoClasificacion: 'CLASIFICADO',
        contieneMascara: true,
      },
      {
        id: 'MOV-102',
        fecha: '2026-11-03',
        descripcion: 'Arriendo mensual de vivienda canon',
        monto: 1250000,
        tipo: 'GASTO',
        categoria: 'ESENCIALES',
        subcategoria: 'VIVIENDA',
        palabraDetonante: 'arriendo',
        estadoClasificacion: 'CLASIFICADO',
      },
      {
        id: 'MOV-103',
        fecha: '2026-11-05',
        descripcion: 'Supermercado compra víveres quincena',
        monto: 480000,
        tipo: 'GASTO',
        categoria: 'ESENCIALES',
        subcategoria: 'MERCADO',
        palabraDetonante: 'supermercado',
        estadoClasificacion: 'CLASIFICADO',
      },
      {
        id: 'MOV-104',
        fecha: '2026-11-08',
        descripcion: 'Pago acueducto agua y energía luz epm',
        monto: 210000,
        tipo: 'GASTO',
        categoria: 'ESENCIALES',
        subcategoria: 'SERVICIOS',
        palabraDetonante: 'acueducto',
        estadoClasificacion: 'CLASIFICADO',
      },
      {
        id: 'MOV-105',
        fecha: '2026-11-10',
        descripcion: 'Aporte a fondo de emergencia tranquilidad colchon',
        monto: 400000,
        tipo: 'GASTO',
        categoria: 'AHORRO_INVERSION',
        subcategoria: 'COLCHON',
        palabraDetonante: 'colchón',
        estadoClasificacion: 'CLASIFICADO',
      },
      {
        id: 'MOV-106',
        fecha: '2026-11-12',
        descripcion: 'Recarga tarjeta metro y pasajes transporte',
        monto: 110000,
        tipo: 'GASTO',
        categoria: 'ESENCIALES',
        subcategoria: 'TRANSPORTE',
        palabraDetonante: 'metro',
        estadoClasificacion: 'CLASIFICADO',
      },
      {
        id: 'MOV-107',
        fecha: '2026-11-15',
        descripcion: 'Restaurante cena familiar y café disfrute',
        monto: 160000,
        tipo: 'GASTO',
        categoria: 'DISFRUTE',
        subcategoria: null,
        palabraDetonante: 'restaurante',
        estadoClasificacion: 'CLASIFICADO',
      },
      {
        id: 'MOV-108',
        fecha: '2026-11-18',
        descripcion: 'Consignación o transferencia recibida de apoyo',
        monto: 250000,
        tipo: 'INGRESO',
        categoria: 'PENDIENTE',
        subcategoria: null,
        palabraDetonante: null,
        estadoClasificacion: 'PENDIENTE',
      },
    ];

    setMovimientos(datosPorDefecto);
    setDeclarados({
      cantidadMovimientos: 8,
      totalIngresos: 4050000,
      totalGastos: 2610000,
    });
    setCargado(true);
  }, []);

  // Recálculo dinámico en cliente de los 4 controles de integridad
  const {
    controlA,
    controlB,
    controlC,
    controlD_Ingresos,
    controlD_Gastos,
    controlesConformes,
    movimientosPendientes,
    resumenCategorias,
    totalIngresosCalculado,
    totalGastosCalculado,
  } = useMemo(() => {
    const totalLineas = movimientos.length;

    // Control A: Cantidad de líneas
    const controlAConforme = totalLineas === declarados.cantidadMovimientos;
    const controlADiferencia = totalLineas - declarados.cantidadMovimientos;
    const controlA = {
      conforme: controlAConforme,
      declarado: declarados.cantidadMovimientos,
      calculado: totalLineas,
      diferencia: controlADiferencia,
      mensaje: controlAConforme
        ? `Líneas recibidas (${totalLineas}) coinciden exactamente con lo declarado.`
        : `Diferencia de líneas: procesadas ${totalLineas} vs declaradas ${declarados.cantidadMovimientos} (${controlADiferencia > 0 ? '+' : ''}${controlADiferencia}).`,
    };

    // Control B: Unicidad de IDs
    const conteoIds: Record<string, number> = {};
    for (const m of movimientos) {
      conteoIds[m.id] = (conteoIds[m.id] || 0) + 1;
    }
    const duplicados = Object.keys(conteoIds).filter((id) => conteoIds[id] > 1);
    const controlB = {
      conforme: duplicados.length === 0,
      declarado: 1,
      calculado: duplicados.length === 0 ? 1 : duplicados.length,
      diferencia: duplicados.length,
      mensaje:
        duplicados.length === 0
          ? 'Cada ID aparece exactamente una vez.'
          : `IDs duplicados detectados: ${duplicados.join(', ')}.`,
      duplicados,
    };

    // Control C: Conteo de IDs distintos vs declarado
    const idsUnicos = new Set(movimientos.map((m) => m.id)).size;
    const controlCConforme = idsUnicos === declarados.cantidadMovimientos;
    const controlCDiferencia = idsUnicos - declarados.cantidadMovimientos;
    const controlC = {
      conforme: controlCConforme,
      declarado: declarados.cantidadMovimientos,
      calculado: idsUnicos,
      diferencia: controlCDiferencia,
      mensaje: controlCConforme
        ? `Conteo de IDs distintos (${idsUnicos}) coincide con la cantidad declarada.`
        : `Conteo de IDs distintos (${idsUnicos}) difiere de lo declarado (${declarados.cantidadMovimientos}).`,
    };

    // Control D: Balance exacto de sumas
    let sumIngresos = 0;
    let sumGastos = 0;
    for (const m of movimientos) {
      const val = Number(m.monto) || 0;
      if (m.tipo === 'INGRESO') {
        sumIngresos += val;
      } else {
        sumGastos += val;
      }
    }

    const difIngresos = Math.round((sumIngresos - declarados.totalIngresos + Number.EPSILON) * 100) / 100;
    const difGastos = Math.round((sumGastos - declarados.totalGastos + Number.EPSILON) * 100) / 100;
    const conformeIngresos = Math.abs(difIngresos) < 0.01;
    const conformeGastos = Math.abs(difGastos) < 0.01;

    const controlD_Ingresos = {
      conforme: conformeIngresos,
      declarado: declarados.totalIngresos,
      calculado: sumIngresos,
      diferencia: difIngresos,
      mensaje: conformeIngresos
        ? `Ingresos calculados (${formatearMoneda(sumIngresos)}) coinciden con lo declarado.`
        : `Diferencia en ingresos: Calculado ${formatearMoneda(sumIngresos)} vs Declarado ${formatearMoneda(declarados.totalIngresos)} (${difIngresos > 0 ? '+' : ''}${formatearMoneda(difIngresos)}).`,
    };

    const controlD_Gastos = {
      conforme: conformeGastos,
      declarado: declarados.totalGastos,
      calculado: sumGastos,
      diferencia: difGastos,
      mensaje: conformeGastos
        ? `Gastos calculados (${formatearMoneda(sumGastos)}) coinciden con lo declarado.`
        : `Diferencia en gastos: Calculado ${formatearMoneda(sumGastos)} vs Declarado ${formatearMoneda(declarados.totalGastos)} (${difGastos > 0 ? '+' : ''}${formatearMoneda(difGastos)}).`,
    };

    const controlesConformes =
      controlA.conforme &&
      controlB.conforme &&
      controlC.conforme &&
      controlD_Ingresos.conforme &&
      controlD_Gastos.conforme;

    // Conteo de filas pendientes
    const pendientes = movimientos.filter(
      (m) => m.categoria === 'PENDIENTE' || m.estadoClasificacion === 'PENDIENTE'
    );

    // Resumen agregado con trazabilidad por IDs
    const grupos: Record<
      string,
      {
        nombre: string;
        categoria: CategoriaMovimiento;
        subcategoria: SubcategoriaMovimiento | null;
        total: number;
        ids: string[];
      }
    > = {};

    for (const m of movimientos) {
      if (m.categoria === 'PENDIENTE') continue;

      let clave: string = m.categoria;
      let nombre: string = m.categoria;

      if (m.categoria === 'INGRESO') {
        nombre = 'Ingresos del mes';
      } else if (m.categoria === 'ESENCIALES') {
        nombre = m.subcategoria ? `Esenciales (${m.subcategoria})` : 'Esenciales';
        clave = `ESENCIALES_${m.subcategoria || 'GENERAL'}`;
      } else if (m.categoria === 'AHORRO_INVERSION') {
        nombre =
          m.subcategoria === 'COLCHON'
            ? 'Ahorro: Colchón (Emergencias)'
            : 'Ahorro: Metas e Inversión';
        clave = `AHORRO_${m.subcategoria || 'GENERAL'}`;
      } else if (m.categoria === 'DISFRUTE') {
        nombre = 'Disfrute y bienestar';
      } else if (m.categoria === 'IMPREVISTOS') {
        nombre = 'Imprevistos';
      }

      if (!grupos[clave]) {
        grupos[clave] = {
          nombre,
          categoria: m.categoria,
          subcategoria: m.subcategoria,
          total: 0,
          ids: [],
        };
      }

      grupos[clave].total += Number(m.monto) || 0;
      grupos[clave].ids.push(m.id);
    }

    const resumenCategorias = Object.values(grupos).sort((a, b) => b.total - a.total);

    return {
      controlA,
      controlB,
      controlC,
      controlD_Ingresos,
      controlD_Gastos,
      controlesConformes,
      movimientosPendientes: pendientes,
      resumenCategorias,
      totalIngresosCalculado: sumIngresos,
      totalGastosCalculado: sumGastos,
    };
  }, [movimientos, declarados]);

  // Manejadores de edición en línea reactiva
  const handleActualizarDescripcion = (id: string, nuevaDescripcion: string) => {
    setMovimientos((prev) =>
      prev.map((m) => (m.id === id ? { ...m, descripcion: nuevaDescripcion } : m))
    );
  };

  const handleActualizarMonto = (id: string, nuevoMontoStr: string) => {
    const val = parseFloat(nuevoMontoStr) || 0;
    setMovimientos((prev) => prev.map((m) => (m.id === id ? { ...m, monto: val } : m)));
  };

  const handleActualizarTipo = (id: string, nuevoTipo: TipoMovimiento) => {
    setMovimientos((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        // Si el tipo pasa a INGRESO, adaptamos la categoría por consistencia
        if (nuevoTipo === 'INGRESO') {
          return {
            ...m,
            tipo: nuevoTipo,
            categoria: 'INGRESO',
            subcategoria: null,
            estadoClasificacion: 'CLASIFICADO',
          };
        }
        // Si pasa a GASTO y estaba en INGRESO, lo dejamos en ESENCIALES o PENDIENTE
        return {
          ...m,
          tipo: nuevoTipo,
          categoria: m.categoria === 'INGRESO' ? 'ESENCIALES' : m.categoria,
        };
      })
    );
  };

  const handleActualizarCategoria = (id: string, nuevaCat: string) => {
    setMovimientos((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;

        if (nuevaCat === 'PENDIENTE') {
          return {
            ...m,
            categoria: 'PENDIENTE',
            estadoClasificacion: 'PENDIENTE',
          };
        }

        const cat = nuevaCat as CategoriaMovimiento;
        const estado = 'CLASIFICADO';

        if (cat === 'INGRESO') {
          return {
            ...m,
            tipo: 'INGRESO',
            categoria: 'INGRESO',
            subcategoria: null,
            estadoClasificacion: estado,
          };
        }

        if (cat === 'AHORRO_INVERSION') {
          return {
            ...m,
            tipo: 'GASTO',
            categoria: cat,
            subcategoria: m.subcategoria === 'METAS_INVERSION' ? 'METAS_INVERSION' : 'COLCHON',
            estadoClasificacion: estado,
          };
        }

        return {
          ...m,
          tipo: 'GASTO',
          categoria: cat,
          subcategoria: cat === 'ESENCIALES' ? m.subcategoria || 'VIVIENDA' : null,
          estadoClasificacion: estado,
        };
      })
    );
  };

  const handleActualizarSubcategoria = (id: string, nuevaSub: string) => {
    setMovimientos((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              subcategoria: (nuevaSub || null) as SubcategoriaMovimiento | null,
            }
          : m
      )
    );
  };

  const handleEliminarFila = (id: string) => {
    if (confirm(`¿Deseas eliminar la fila con ID "${id}" del lote a importar?`)) {
      setMovimientos((prev) => prev.filter((m) => m.id !== id));
    }
  };

  // Guardar y Aprobar definitivo
  const handleAprobarYGuardar = async () => {
    setMensajeErrorGuardado(null);
    setMensajeExito(null);

    if (!controlesConformes) {
      setMensajeErrorGuardado(
        'Bloqueo de seguridad: No se puede aprobar el lote mientras exista al menos un control en rojo.'
      );
      return;
    }

    if (movimientosPendientes.length > 0) {
      setMensajeErrorGuardado(
        `Bloqueo de seguridad: Tienes ${movimientosPendientes.length} movimiento(s) en estado PENDIENTE. Asígnales una categoría válida antes de continuar.`
      );
      return;
    }

    setGuardando(true);

    try {
      const res = await fetch('/api/importacion/aprobar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movimientos,
          declarados,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.exito) {
        setMensajeErrorGuardado(
          data.mensaje || 'Error al aprobar y persistir los movimientos. Revisa los controles.'
        );
        setGuardando(false);
        return;
      }

      setMensajeExito(
        `¡Aprobación exitosa! Se guardaron ${data.cantidadGuardada} movimientos. Redirigiendo a Mi mes...`
      );
      sessionStorage.removeItem('finanzas_claras_revision');

      // Redirigir a Mi mes tras confirmar
      setTimeout(() => {
        router.push('/');
      }, 1200);
    } catch (err) {
      setMensajeErrorGuardado(
        'Error de conexión al intentar guardar los movimientos aprobados.'
      );
      setGuardando(false);
    }
  };

  if (!cargado) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
        <p>Cargando información para revisión...</p>
      </div>
    );
  }

  const estaBloqueado = !controlesConformes || movimientosPendientes.length > 0;

  return (
    <div>
      {/* Encabezado */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>
            Revisar y aprobar movimientos importados
          </h1>
          <span className="badge badge-neutro">Etapa 6: Custodia Humana</span>
        </div>
        <p style={{ color: 'var(--color-texto-secundario)', marginTop: '0.35rem' }}>
          Verifica que los datos coincidan fielmente con tu extracto. Puedes editar directamente cualquier
          campo. El botón de guardar se habilitará únicamente cuando los 4 controles estén en verde y no
          haya pendientes.
        </p>
      </div>

      {/* AVISO DE PRIVACIDAD DESTACADO Y VISIBLE */}
      <div
        className="alerta alerta-privacidad"
        role="region"
        aria-label="Aviso prioritario de privacidad"
        style={{ borderWidth: '2px', borderColor: '#0d9488' }}
      >
        <span className="alerta-icono" aria-hidden="true" style={{ fontSize: '1.5rem' }}>
          🔒
        </span>
        <div className="alerta-contenido">
          <div className="alerta-titulo" style={{ fontSize: '1.05rem', color: '#0f766e' }}>
            Aviso de privacidad importante:
          </div>
          <p style={{ fontWeight: 600, fontSize: '0.95rem' }}>
            Revisa que la descripción no tenga nombres de personas o empresas.
          </p>
          <p style={{ fontSize: '0.88rem', marginTop: '0.2rem' }}>
            Las secuencias de 6 o más dígitos han sido protegidas automáticamente con <code>***</code>. Si
            alguna descripción contiene datos personales privados, edítala directamente en la tabla antes de
            aprobar.
          </p>
        </div>
      </div>

      {/* PANEL CON LOS 4 CONTROLES DE INTEGRIDAD (VERDE O ROJO) */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem' }}>
          Panel de Integridad (4 Controles Estrictos)
        </h2>

        <div className="semaforo-grid" role="region" aria-label="Semáforos de integridad matemática">
          {/* Control A: Cantidad de líneas */}
          <div className={`semaforo-tarjeta ${controlA.conforme ? 'semaforo-verde' : 'semaforo-rojo'}`}>
            <div className="semaforo-header">
              <span className="semaforo-titulo">Control A: Cantidad de líneas</span>
              <span className={`badge ${controlA.conforme ? 'badge-exito' : 'badge-error'}`}>
                {controlA.conforme ? 'Cumplido' : 'Fallido'}
              </span>
            </div>
            <div className="semaforo-cuerpo">
              <p>{controlA.mensaje}</p>
              <div style={{ marginTop: '0.35rem', fontSize: '0.8rem', opacity: 0.85 }}>
                Recibidas: <strong>{controlA.calculado}</strong> | Declaradas:{' '}
                <strong>{controlA.declarado}</strong>
              </div>
            </div>
          </div>

          {/* Control B: Cada ID aparece una vez */}
          <div className={`semaforo-tarjeta ${controlB.conforme ? 'semaforo-verde' : 'semaforo-rojo'}`}>
            <div className="semaforo-header">
              <span className="semaforo-titulo">Control B: Unicidad de IDs</span>
              <span className={`badge ${controlB.conforme ? 'badge-exito' : 'badge-error'}`}>
                {controlB.conforme ? 'Cumplido' : 'Fallido'}
              </span>
            </div>
            <div className="semaforo-cuerpo">
              <p>{controlB.mensaje}</p>
              <div style={{ marginTop: '0.35rem', fontSize: '0.8rem', opacity: 0.85 }}>
                {controlB.conforme ? (
                  <span>Sin colisión de códigos.</span>
                ) : (
                  <span>IDs duplicados: {controlB.duplicados?.join(', ')}</span>
                )}
              </div>
            </div>
          </div>

          {/* Control C: Conteo de IDs distintos */}
          <div className={`semaforo-tarjeta ${controlC.conforme ? 'semaforo-verde' : 'semaforo-rojo'}`}>
            <div className="semaforo-header">
              <span className="semaforo-titulo">Control C: Conteo de IDs</span>
              <span className={`badge ${controlC.conforme ? 'badge-exito' : 'badge-error'}`}>
                {controlC.conforme ? 'Cumplido' : 'Fallido'}
              </span>
            </div>
            <div className="semaforo-cuerpo">
              <p>{controlC.mensaje}</p>
              <div style={{ marginTop: '0.35rem', fontSize: '0.8rem', opacity: 0.85 }}>
                Únicos: <strong>{controlC.calculado}</strong> | Esperados:{' '}
                <strong>{controlC.declarado}</strong>
              </div>
            </div>
          </div>

          {/* Control D: Suma de ingresos y gastos */}
          <div
            className={`semaforo-tarjeta ${
              controlD_Ingresos.conforme && controlD_Gastos.conforme
                ? 'semaforo-verde'
                : 'semaforo-rojo'
            }`}
          >
            <div className="semaforo-header">
              <span className="semaforo-titulo">Control D: Balance de sumas</span>
              <span
                className={`badge ${
                  controlD_Ingresos.conforme && controlD_Gastos.conforme
                    ? 'badge-exito'
                    : 'badge-error'
                }`}
              >
                {controlD_Ingresos.conforme && controlD_Gastos.conforme ? 'Cumplido' : 'Descuadre'}
              </span>
            </div>
            <div className="semaforo-cuerpo">
              <p style={{ marginBottom: '0.25rem' }}>{controlD_Ingresos.mensaje}</p>
              <p>{controlD_Gastos.mensaje}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alerta de filas PENDIENTES si existen */}
      {movimientosPendientes.length > 0 && (
        <div className="alerta alerta-advertencia" role="alert" aria-live="polite">
          <span className="alerta-icono" aria-hidden="true">
            ⏳
          </span>
          <div className="alerta-contenido">
            <div className="alerta-titulo">Movimientos pendientes de categorización</div>
            <p>
              Tienes <strong>{movimientosPendientes.length}</strong> movimiento(s) en estado{' '}
              <span className="badge badge-alerta">PENDIENTE</span>. Por favor selecciona a qué categoría
              corresponde cada uno para asegurar que tu diagnóstico refleje la realidad.
              <br />
              IDs pendientes:{' '}
              {movimientosPendientes.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  className="id-tag"
                  onClick={() => setIdResaltado(m.id)}
                  title={`Ir al movimiento ${m.id}`}
                >
                  {m.id}
                </button>
              ))}
            </p>
          </div>
        </div>
      )}

      {/* TABLA INTERACTIVA DE MOVIMIENTOS POR ID */}
      <div style={{ marginBottom: '2rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.75rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            Detalle interactivo de movimientos ({movimientos.length})
          </h2>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-texto-mutado)' }}>
            Haz clic en cualquier descripción o monto para editarlo en línea
          </span>
        </div>

        <div className="tabla-contenedor">
          <table className="tabla-accesible" aria-label="Tabla de revisión interactiva de movimientos">
            <thead>
              <tr>
                <th scope="col" style={{ width: '90px' }}>
                  ID
                </th>
                <th scope="col" style={{ width: '105px' }}>
                  Fecha
                </th>
                <th scope="col" style={{ minWidth: '220px' }}>
                  Descripción (editable)
                </th>
                <th scope="col" style={{ width: '110px' }}>
                  Tipo
                </th>
                <th scope="col" style={{ minWidth: '150px' }}>
                  Categoría
                </th>
                <th scope="col" style={{ minWidth: '150px' }}>
                  Subcategoría
                </th>
                <th scope="col" style={{ width: '120px' }}>
                  Valor ($)
                </th>
                <th scope="col" style={{ minWidth: '110px' }}>
                  Palabra clave
                </th>
                <th scope="col" style={{ width: '110px' }}>
                  Estado
                </th>
                <th scope="col" style={{ width: '60px' }}>
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {movimientos.map((mov) => {
                const esPendiente =
                  mov.categoria === 'PENDIENTE' || mov.estadoClasificacion === 'PENDIENTE';
                const esResaltado = idResaltado === mov.id;

                return (
                  <tr
                    key={mov.id}
                    id={`fila-${mov.id}`}
                    className={`${esPendiente ? 'fila-pendiente' : ''} ${
                      esResaltado ? 'fila-resaltada' : ''
                    }`}
                  >
                    {/* ID */}
                    <td data-label="ID">
                      <span
                        className="id-tag"
                        style={{ cursor: 'default', fontWeight: 700 }}
                        title={`Identificador ${mov.id}`}
                      >
                        {mov.id}
                      </span>
                    </td>

                    {/* Fecha */}
                    <td data-label="Fecha">
                      <span style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{mov.fecha}</span>
                    </td>

                    {/* Descripción editable en línea */}
                    <td data-label="Descripción">
                      <input
                        type="text"
                        className="campo-control"
                        value={mov.descripcion}
                        onChange={(e) => handleActualizarDescripcion(mov.id, e.target.value)}
                        aria-label={`Editar descripción para ${mov.id}`}
                        style={{
                          fontSize: '0.85rem',
                          padding: '0.35rem 0.5rem',
                          backgroundColor: mov.contieneMascara ? '#f0fdf4' : 'transparent',
                        }}
                      />
                      {mov.contieneMascara && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            color: '#15803d',
                            display: 'block',
                            marginTop: '0.15rem',
                          }}
                        >
                          Números protegidos con ***
                        </span>
                      )}
                    </td>

                    {/* Tipo editable */}
                    <td data-label="Tipo">
                      <select
                        className="campo-select"
                        value={mov.tipo}
                        onChange={(e) =>
                          handleActualizarTipo(mov.id, e.target.value as TipoMovimiento)
                        }
                        aria-label={`Tipo de movimiento para ${mov.id}`}
                        style={{ fontSize: '0.85rem', padding: '0.35rem 0.5rem' }}
                      >
                        <option value="INGRESO">Ingreso</option>
                        <option value="GASTO">Gasto</option>
                      </select>
                    </td>

                    {/* Categoría editable */}
                    <td data-label="Categoría">
                      <select
                        className="campo-select"
                        value={mov.categoria}
                        onChange={(e) => handleActualizarCategoria(mov.id, e.target.value)}
                        aria-label={`Categoría propuesta para ${mov.id}`}
                        style={{
                          fontSize: '0.85rem',
                          padding: '0.35rem 0.5rem',
                          fontWeight: esPendiente ? 700 : 500,
                          borderColor: esPendiente ? '#d97706' : undefined,
                        }}
                      >
                        <option value="PENDIENTE">-- PENDIENTE --</option>
                        <option value="INGRESO">Ingreso</option>
                        <option value="ESENCIALES">Esenciales</option>
                        <option value="AHORRO_INVERSION">Ahorro e Inversión</option>
                        <option value="DISFRUTE">Disfrute</option>
                        <option value="IMPREVISTOS">Imprevistos</option>
                      </select>
                    </td>

                    {/* Subcategoría editable condicional */}
                    <td data-label="Subcategoría">
                      {mov.categoria === 'AHORRO_INVERSION' ? (
                        <select
                          className="campo-select"
                          value={mov.subcategoria || 'COLCHON'}
                          onChange={(e) => handleActualizarSubcategoria(mov.id, e.target.value)}
                          aria-label={`Subcategoría de ahorro para ${mov.id}`}
                          style={{ fontSize: '0.82rem', padding: '0.35rem 0.5rem' }}
                        >
                          <option value="COLCHON">Colchón (Emergencias)</option>
                          <option value="METAS_INVERSION">Metas / Inversión</option>
                        </select>
                      ) : mov.categoria === 'ESENCIALES' ? (
                        <select
                          className="campo-select"
                          value={mov.subcategoria || 'VIVIENDA'}
                          onChange={(e) => handleActualizarSubcategoria(mov.id, e.target.value)}
                          aria-label={`Subcategoría de esenciales para ${mov.id}`}
                          style={{ fontSize: '0.82rem', padding: '0.35rem 0.5rem' }}
                        >
                          <option value="VIVIENDA">Vivienda</option>
                          <option value="MERCADO">Mercado</option>
                          <option value="SERVICIOS">Servicios</option>
                          <option value="TRANSPORTE">Transporte</option>
                          <option value="SALUD">Salud</option>
                          <option value="DEUDAS">Deudas</option>
                        </select>
                      ) : (
                        <span style={{ color: 'var(--color-texto-mutado)', fontSize: '0.82rem' }}>
                          No aplica
                        </span>
                      )}
                    </td>

                    {/* Valor editable */}
                    <td data-label="Valor">
                      <input
                        type="number"
                        className="campo-control"
                        value={mov.monto}
                        onChange={(e) => handleActualizarMonto(mov.id, e.target.value)}
                        aria-label={`Monto para ${mov.id}`}
                        style={{
                          fontSize: '0.85rem',
                          padding: '0.35rem 0.5rem',
                          textAlign: 'right',
                        }}
                      />
                    </td>

                    {/* Palabra de respaldo */}
                    <td data-label="Palabra clave">
                      <span
                        style={{
                          fontSize: '0.82rem',
                          color: mov.palabraDetonante ? 'var(--color-primario-oscuro)' : '#64748b',
                          fontStyle: mov.palabraDetonante ? 'italic' : 'normal',
                        }}
                      >
                        {mov.palabraDetonante || 'Sin coincidencia'}
                      </span>
                    </td>

                    {/* Estado de la fila */}
                    <td data-label="Estado">
                      <span className={`badge ${esPendiente ? 'badge-alerta' : 'badge-exito'}`}>
                        {mov.estadoClasificacion}
                      </span>
                    </td>

                    {/* Acción eliminar */}
                    <td data-label="Acción">
                      <button
                        type="button"
                        className="btn btn-peligro btn-sm"
                        onClick={() => handleEliminarFila(mov.id)}
                        aria-label={`Eliminar fila ${mov.id}`}
                        title="Eliminar esta fila"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* RESUMEN AGREGADO POR CATEGORÍAS Y SUBCATEGORÍAS CON TRAZABILIDAD DE IDS */}
      <div className="tarjeta" style={{ marginBottom: '2rem' }}>
        <div className="tarjeta-header">
          <div>
            <h2 className="tarjeta-titulo">Resumen Agregado y Trazabilidad por IDs</h2>
            <p className="tarjeta-subtitulo">
              Haz clic en cualquier ID para resaltar su fila correspondiente en la tabla superior.
            </p>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.9rem' }}>
            <div>
              Ingresos calculados: <strong>{formatearMoneda(totalIngresosCalculado)}</strong>
            </div>
            <div>
              Gastos calculados: <strong>{formatearMoneda(totalGastosCalculado)}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {resumenCategorias.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.65rem 0.85rem',
                backgroundColor: 'var(--color-fondo)',
                borderRadius: 'var(--radio-md)',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div>
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{item.nombre}</span>
                <div style={{ marginTop: '0.2rem' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--color-texto-mutado)', marginRight: '0.4rem' }}>
                    IDs asociados:
                  </span>
                  {item.ids.map((id) => (
                    <button
                      type="button"
                      key={id}
                      className="id-tag"
                      onClick={() => {
                        setIdResaltado(id);
                        const el = document.getElementById(`fila-${id}`);
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                      title={`Ver fila ${id}`}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--color-texto-primario)' }}>
                {formatearMoneda(item.total)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FEEDBACK Y BOTÓN DE APROBACIÓN */}
      {mensajeErrorGuardado && (
        <div className="alerta alerta-error" role="alert" aria-live="assertive">
          <span className="alerta-icono" aria-hidden="true">
            ⚠️
          </span>
          <div className="alerta-contenido">
            <div className="alerta-titulo">No es posible aprobar aún</div>
            <p>{mensajeErrorGuardado}</p>
          </div>
        </div>
      )}

      {mensajeExito && (
        <div className="alerta alerta-privacidad" role="alert" aria-live="polite">
          <span className="alerta-icono" aria-hidden="true">
            ✅
          </span>
          <div className="alerta-contenido">
            <div className="alerta-titulo">Operación confirmada</div>
            <p>{mensajeExito}</p>
          </div>
        </div>
      )}

      {/* Panel de bloqueo estricto */}
      {estaBloqueado && (
        <div
          className="alerta alerta-advertencia"
          role="note"
          style={{ marginBottom: '1.25rem' }}
        >
          <span className="alerta-icono" aria-hidden="true">
            🛑
          </span>
          <div className="alerta-contenido">
            <div className="alerta-titulo">Aprobación bloqueada preventivamente</div>
            <p>
              Para poder guardar tus movimientos del mes, es indispensable que todos los controles de
              verificación se encuentren en verde y que todas las transacciones tengan una categoría definida.
              Revisa las filas resaltadas y las discrepancias numéricas arriba indicadas.
            </p>
          </div>
        </div>
      )}

      {/* Barra de acción final con botón bloqueado estrictamente */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          padding: '1.25rem',
          backgroundColor: 'var(--color-superficie)',
          border: '1px solid var(--color-borde)',
          borderRadius: 'var(--radio-lg)',
          boxShadow: 'var(--sombra-md)',
        }}
      >
        <Link href="/importar" className="btn btn-secundario">
          &larr; Volver a editar texto crudo
        </Link>

        <button
          type="button"
          className="btn btn-primario btn-lg"
          onClick={handleAprobarYGuardar}
          disabled={estaBloqueado || guardando}
          aria-disabled={estaBloqueado || guardando}
          title={
            estaBloqueado
              ? 'Bloqueado: Resuelve los controles en rojo y movimientos pendientes antes de guardar'
              : 'Aprobar y guardar movimientos en el mes'
          }
        >
          {guardando ? (
            <>
              <span aria-hidden="true">⏳</span> Guardando movimientos...
            </>
          ) : (
            <>
              <span aria-hidden="true">✓</span> Aprobar y guardar movimientos
            </>
          )}
        </button>
      </div>
    </div>
  );
}
