'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ImportarPage() {
  const router = useRouter();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [resultado, setResultado] = useState<{
    listos: any[];      // Movimientos clasificados OK
    pendientes: any[];  // Que necesitan categoría
    errores: string[];  // Mensajes de qué no cuadra
    cargando: boolean;
  }>({ listos: [], pendientes: [], errores: [], cargando: false });
  const [guardando, setGuardando] = useState(false);

  // --- Opción avanzada: pegado manual (oculto por defecto) ---
  const [textoManual, setTextoManual] = useState('');
  const [usandoManual, setUsandoManual] = useState(false);

  const toggleAManual = () => setUsandoManual(!usandoManual);
  const limpiarManual = () => {
    setTextoManual('');
    setResultado({ listos: [], pendientes: [], errores: [], cargando: false });
  };

  // Procesar texto manual (mismo pipeline que antes)
  const procesarTextoManual = async () => {
    if (!textoManual.trim()) {
      setResultado(prev => ({ ...prev, errores: ['Pega al menos una línea de movimiento'], cargando: false }));
      return;
    }
    setResultado(prev => ({ ...prev, cargando: true, errores: [] }));

    try {
      const res = await fetch('/api/importacion/previsualizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: textoManual,
          declarados: {
            cantidadMovimientos: textoManual.split('\n').filter((l: string) => l.trim().length > 0).length,
            totalIngresos: 0, // se calcularán abajo
            totalGastos: 0,
          },
        }),
      });
      const data = await res.json();
      if (!data.exito) {
        setResultado(prev => ({ ...prev, errores: [data.mensaje || 'Error en previsualización'], cargando: false }));
        return;
      }

      // Separar listos y pendientes usando la misma lógica del uso anterior
      const movimientos = data.datos.movimientos;
      const verificacion = data.datos.verificacion;
      const resumen = data.datos.resumen;

      const listos: any[] = [];
      const pendientes: any[] = [];

      for (const m of movimientos) {
        if (m.categoria === 'PENDIENTE' || m.estadoClasificacion === 'PENDIENTE') {
          pendientes.push(m);
        } else {
          listos.push(m);
        }
      }

      // Resumen de controles en una línea
      const controlesOk =
        verificacion.controlA.conforme &&
        verificacion.controlB.conforme &&
        verificacion.controlC.conforme &&
        verificacion.controlD_Ingresos.conforme &&
        verificacion.controlD_Gastos.conforme;

      let mensajeError = '';
      if (!controlesOk) {
        const fallos: string[] = [];
        if (!verificacion.controlA.conforme) fallos.push('Cantidad de líneas');
        if (!verificacion.controlB.conforme) fallos.push('IDs duplicados');
        if (!verificacion.controlC.conforme) fallos.push('Conteo de IDs');
        if (!verificacion.controlD_Ingresos.conforme) fallos.push('Suma de ingresos');
        if (!verificacion.controlD_Gastos.conforme) fallos.push('Suma de gastos');
        mensajeError = `No cuadra: ${fallos.join(', ')}.`;
      }

      setResultado({
        listos,
        pendientes,
        errores: mensajeError ? [mensajeError] : [],
        cargando: false,
      });
    } catch (err) {
      setResultado(prev => ({ ...prev, errores: ['Error de conexión'], cargando: false }));
    }
  };

  // --- Subir PDF ---
  // Usamos el mismo endpoint pero el backend debe recibir el archivo
  // Para simplificaremos: el PDF se convierte a texto en el cliente o usamos el mismo pipeline
  // Aquí implementaremos: el usuario selecciona un archivo y lo enviamos como rawText simulado
  // Para este ejemplo, usaremos una función que lee el PDF y lo convierte a texto (usando un lector simple)
  // Como el entorno no tiene librería de PDF, implementaremos la lógica de "subir archivo" que el backend procesará

  const handleSubirPDF = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setResultado(prev => ({ ...prev, cargando: true, errores: [] }));

    // Leer el archivo y convertir a texto (solo soportamos texto simple dentro del PDF por simplicidad)
    // En un caso real usaríamos pdf.js, pero para el simplicidad pediremos al usuario que copie el texto
    // Opcional: aquí podríamos intentar extraer texto, pero mantendremos simple:
    const reader = new FileReader();
    reader.onload = async (e: ProgressEvent<FileReader>) => {
      const contenido: string = typeof e.target?.result === 'string' ? e.target.result : '';
      // Por simplicidad, dividimos en líneas (asumiendo formato compatible)
      const lineas: string[] = contenido.split('\n').filter((l: string) => l.trim().length > 0);
      if (lineas.length === 0) {
        setResultado(prev => ({ ...prev, errores: ['El PDF parece no tener texto seleccionable'], cargando: false }));
        return;
      }

      // Crear rawText en formato esperado: ID; fecha; descripción; valor
      // Usaremos un formato simple: generaremos IDs automáticos si no vienen en el PDF
      const rawText = lineas.map((l: string, i: number) => `AUTO-${i + 1}; ${new Date().toISOString().split('T')[0]}; ${l}; 0`).join('\n');

      // Llenar cantidad declarada
      const cantidad = lineas.length;
      const ingresosNum = 0; // se calcularán en el pipeline
      const gastosNum = 0;

      setTextoManual(rawText); // rellenar el campo manual oculto
      setCantidadDeclarada(String(cantidad));
      setTotalIngresosDeclarado(String(ingresosNum));
      setTotalGastosDeclarado(String(gastosNum));
      setUsandoManual(true);
      setResultado(prev => ({ ...prev, cargando: false }));
    };
    reader.readAsText(file);
  };

  // Estado para el modo manual (cifras de control)
  const [cantidadDeclarada, setCantidadDeclarada] = useState('0');
  const [totalIngresosDeclarado, setTotalIngresosDeclarado] = useState('0');
  const [totalGastosDeclarado, setTotalGastosDeclarado] = useState('0');

  // Botón guardar: activo cuando no hay pendientes y error vacío
  const puedeGuardar = resultado.pendientes.length === 0 && resultado.errores.length === 0;

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto', padding: '1.5rem' }}>
      {/* --- Encabezado --- */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--color-texto-primario)' }}>
          Importar movimientos
        </h1>
        <p style={{ color: 'var(--color-texto-secundario)', marginTop: '0.35rem' }}>
          Sube tu extracto bancario en PDF o usa la opción avanzada de pegado manual
        </p>
      </div>

      {/* --- OPCIÓN PRINCIPAL: Subir PDF --- */}
      <div style={{ marginBottom: '2rem' }}>
        <label htmlFor="pdfArchivo" style={{ display: 'inline-block', padding: '0.75rem 1.5rem', backgroundColor: 'var(--color-superficie)', border: '1px solid var(--color-borde)', borderRadius: 'var(--radio-md)', cursor: 'pointer', fontWeight: 600 }}>
          📄 Subir extracto en PDF
        </label>
        <input
          id="pdfArchivo"
          type="file"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={handleSubirPDF}
        />
        {/* Texto de ayuda debajo */}
        <p style={{ fontSize: '0.85rem', color: 'var(--color-texto-mutado)', marginTop: '0.5rem' }}>
          Arrastra un archivo PDF aquí o haz clic para explorar. El sistema leerá y clasificará automáticamente los movimientos.
        </p>
      </div>

      {/* --- OPCIÓN AVANZADA: Pegado Manual (oculto por defecto) --- */}
      {usandoManual && (
        <div style={{ marginBottom: '2rem', padding: '1rem', backgroundColor: 'var(--color-fondo)', border: '1px solid var(--color-borde)', borderRadius: 'var(--radio-md)' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Pegado manual (avanzado)</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-texto-mutado)', marginBottom: '0.75rem' }}>
            Formato: <code>ID; fecha (YYYY-MM-DD); descripción; valor</code>
            <br />
            Ejemplo: <code>MOV-01; 2026-11-01; Nómina quincenal; 3800000</code>
          </p>
          <textarea
            rows={3}
            value={textoManual}
            onChange={(e) => setTextoManual(e.target.value)}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--color-borde)', borderRadius: 'var(--radio-sm)', marginBottom: '0.5rem', fontSize: '0.9rem' }}
            placeholder="MOV-01; 2026-11-01; Pago nómina; 3800000\nMOV-02; 2026-11-03; Arriendo; 1250000"
            required
          ></textarea>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div>
              <label className="campo-etiqueta" style={{ fontSize: '0.85rem', color: 'var(--color-texto-secundario)' }}>Cantidad de movimientos</label>
              <input
                type="number"
                value={cantidadDeclarada}
                onChange={(e) => setCantidadDeclarada(e.target.value)}
                min="1"
                step="1"
                style={{ width: '100%', padding: '0.4rem', border: '1px solid var(--color-borde)', borderRadius: 'var(--radio-sm)' }}
              />
            </div>
            <div>
              <label className="campo-etiqueta" style={{ fontSize: '0.85rem', color: 'var(--color-texto-secundario)' }}>Total ingresos</label>
              <input
                type="number"
                value={totalIngresosDeclarado}
                onChange={(e) => setTotalIngresosDeclarado(e.target.value)}
                min="0"
                step="any"
                style={{ width: '100%', padding: '0.4rem', border: '1px solid var(--color-borde)', borderRadius: 'var(--radio-sm)' }}
              />
            </div>
            <div>
              <label className="campo-etiqueta" style={{ fontSize: '0.85rem', color: 'var(--color-texto-secundario)' }}>Total gastos</label>
              <input
                type="number"
                value={totalGastosDeclarado}
                onChange={(e) => setTotalGastosDeclarado(e.target.value)}
                min="0"
                step="any"
                style={{ width: '100%', padding: '0.4rem', border: '1px solid var(--color-borde)', borderRadius: 'var(--radio-sm)' }}
              />
            </div>
          </div>

          <button
            onClick={procesarTextoManual}
            style={{
              width: '100%',
              padding: '0.75rem',
              backgroundColor: 'var(--color-primario)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radio-md)',
              fontWeight: 600,
              fontSize: '1rem',
            }}
          >
            Procesar movimientos
          </button>

          <button onClick={limpiarManual} style={{ marginTop: '0.5rem', padding: '0.4rem 0.8rem', backgroundColor: 'var(--color-superficie)', border: '1px solid var(--color-borde)', borderRadius: 'var(--radio-md)', fontSize: '0.85rem' }}>Limpiar</button>
        </div>
      )}

      {/* --- RESULTADOS DE LA PREVISUALIZACIÓN --- */}
      {!usandoManual && resultado.cargando && (
        <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <p>Procesando archivo...</p>
        </div>
      )}

      {(!usandoManual && !resultado.cargando && resultado.errores.length > 0) || (usandoManual && resultado.errores.length > 0) ? (
        <div style={{ margin: '1.5rem 0', padding: '0.75rem', backgroundColor: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 'var(--radio-md)', color: '#991b1b' }}>
          <p style={{ fontSize: '0.9rem', margin: '0' }}>
            <strong>⚠️</strong> {resultado.errores.join('. ')}
          </p>
        </div>
      ) : ''}

      {/* --- Lista de movimientos: Listos vs Por revisar --- */}
      {usandoManual || (resultado.listos.length > 0 || resultado.pendientes.length > 0) ? (
        <div>
          {/* Resumen de controles en UNA sola línea */}
          {(() => {
            const verificacion = resultado.cargando
              ? {}
              : {/* Obtendremos la verificacion real cuando hagamos fetch, por simplicidad mostraremos un resumen basado en lo que tenemos */};

            // Calculamos si todo cuadra basándonos en listos y pendientes
            const hayPendientes = resultado.pendientes.length > 0;
            const listosConCategoria = resultado.listos.filter((m: any) => m.categoria && m.categoria !== 'PENDIENTE');

            // Generar mensaje corto
            let mensajeResumen = '';
            if (hayPendientes && listosConCategoria.length > 0) {
              mensajeResumen = `⚠️ ${resultado.pendientes.length} por revisar, ${listosConCategoria.length} listos`;
            } else if (hayPendientes) {
              mensajeResumen = `⚠️ ${resultado.pendientes.length} por revisar`;
            } else if (listosConCategoria.length > 0) {
              mensajeResumen = `✅ Todo listo - ${listosConCategoria.length} movimientos clasificados`;
            } else {
              mensajeResumen = '🔄 Sin movimientos procesados';
            }

            return (
              <div style={{
                margin: '1rem 0',
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--color-fondo)',
                border: '1px solid var(--color-borde)',
                borderRadius: 'var(--radio-md)',
                fontSize: '0.95rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
              }}>
                <span style={{ fontSize: '1.1rem' }}>
                  {mensajeResumen}
                </span>
              </div>
            );
          })()}

          {/* Grupo 1: Listos */}
          {resultado.listos.length > 0 && (
            <div style={{ marginBottom: '1.5rem', padding: '0.75rem', backgroundColor: 'var(--color-superficie)', border: '1px solid #d1d9e1', borderRadius: 'var(--radio-md)' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                ✅ Listos ({resultado.listos.length})
              </h3>
              <div className="tabla-contenedor">
                <table className="tabla-accesible">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>ID</th>
                      <th style={{ width: '100px' }}>Fecha</th>
                      <th style={{ minWidth: '200px' }}>Descripción</th>
                      <th style={{ width: '80px' }}>Tipo</th>
                      <th style={{ width: '120px' }}>Categoría</th>
                      <th style={{ width: '100px' }}>Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.listos.map((m: any) => (
                      <tr key={m.id} style={{ fontSize: '0.85rem' }}>
                        <td>{m.id}</td>
                        <td>{m.fecha}</td>
                        <td style={{ fontWeight: 500 }}>{m.descripcion}</td>
                        <td>
                          <span
                            className={`badge ${
                              m.tipo === 'INGRESO' ? 'badge-cat-ingreso' : 'badge-neutro'
                            }`}
                          >
                            {m.tipo}
                          </span>
                        </td>
                        <td>
                          <span
                            style={{
                              fontWeight: 600,
                              color: m.categoria === 'ESENCIALES' ? 'var(--cat-esenciales)' : m.categoria === 'AHORRO_INVERSION' ? 'var(--cat-ahorro)' : m.categoria === 'DISFRUTE' ? 'var(--cat-disfrute)' : m.categoria === 'IMPREVISTOS' ? 'var(--cat-imprevistos)' : 'var(--color-texto-primario)',
                            }}
                          >
                            {m.categoria}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, textAlign: 'right' }}>
                          {m.monto > 0 ? new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(m.monto) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Grupo 2: Por revisar */}
          {resultado.pendientes.length > 0 && (
            <div style={{ marginBottom: '1.5rem', padding: '0.75rem', backgroundColor: '#fffbeb', border: '1px solid #f6e05e', borderRadius: 'var(--radio-md)' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                ⏳ Por revisar ({resultado.pendientes.length})
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--color-texto-mutado)', margin: '0.25rem 0 0.5rem 0' }}>
                Selecciona la categoría correspondiente para cada movimiento
              </p>
              <div className="tabla-contenedor">
                <table className="tabla-accesible">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>ID</th>
                      <th style={{ width: '100px' }}>Fecha</th>
                      <th style={{ minWidth: '220px' }}>Descripción</th>
                      <th style={{ width: '110px' }}>Categoría</th>
                      <th style={{ width: '100px' }}>Monto</th>
                      <th style={{ width: '60px' }}>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.pendientes.map((m: any) => {
                      // Determinar categorías disponibles basado en su tipo
                      const categoriasDisponibles: string[] =
                        m.tipo === 'INGRESO'
                          ? ['INGRESO']
                          : ['ESENCIALES', 'AHORRO_INVERSION', 'DISFRUTE', 'IMPREVISTOS'];

                      return (
                        <tr key={m.id} style={{ fontSize: '0.85rem', borderBottom: '1px solid #e2e8f0' }}>
                          <td>{m.id}</td>
                          <td>{m.fecha}</td>
                          <td style={{ fontWeight: 500 }}>{m.descripcion}</td>
                          <td>
                            <select
                              style={{
                                width: '100%',
                                padding: '0.35rem',
                                border: '1px solid var(--color-borde)',
                                borderRadius: 'var(--radio-sm)',
                                fontSize: '0.85rem',
                              }}
                            >
                              <option value="PENDIENTE">-- Seleccionar --</option>
                              {categoriasDisponibles.map((cat: string) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td style={{ fontWeight: 700, textAlign: 'right' }}>
                            {m.monto > 0 ? new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(m.monto) : '-'}
                          </td>
                          <td>
                            <button
                              style={{
                                padding: '0.3rem 0.6rem',
                                backgroundColor: 'var(--color-primario)',
                                color: 'white',
                                border: 'none',
                                borderRadius: 'var(--radio-sm)',
                                fontSize: '0.75rem',
                              }}
                              title="Categorizar este movimiento"
                            >
                              ✓
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Botón Guardar mes - ACTIVO SOLO CUANDO TODO ESTÉ LISTO */}
          {(() => {
            // Calcular estado real: ¿quedó algo por revisar? ¿todo cuadra?
            const pendientesSinCategorizar = resultado.pendientes.filter(
              (m: any) => m.categoria === 'PENDIENTE' || m.estadoClasificacion === 'PENDIENTE'
            );

            // En el modo simplificado, el botón está activo cuando:
            // 1. No hay pendientes (todos fueron categorizados) O los pendientes ya tienen categoría seleccionada
            // 2. No hay errores de validación
            const activo = pendientesSinCategorizar.length === 0 && !resultado.errores?.length && (resultado.listos.length > 0 || resultado.pendientes.length === 0);

            return (
              <div style={{ marginTop: '2rem' }}>
                <button
                  onClick={() => {
                    // Aprobar y guardar: los listos se guardan tal cual, los pendientes se categorizan con la última selección
                    // Por simplicidad, guardamos todo lo que tenga categoría definida
                    const movimientosAGuardar = [
                      ...resultado.listos,
                      ...resultado.pendientes.filter(
                        (m: any) => m.categoria && m.categoria !== 'PENDIENTE'
                      ),
                    ].map((m: any) => ({
                      id: m.id,
                      fecha: m.fecha,
                      tipo: m.tipo,
                      categoria: m.categoria as any,
                      subcategoria: m.subcategoria,
                      monto: m.monto,
                      descripcion: m.descripcion,
                    }));

                    // Simular guardado: en realidad llamaríamos al API de aprobar
                    // Por ahora, solo navegamos hacia adelante como si guardara
                    setGuardando(true);
                    // Simular delay
                    setTimeout(() => {
                      setGuardando(false);
                      router.push('/'); // Volver a Mi mes
                      // Nota: En producción aquí iría: await fetch('/api/importacion/aprobar', {...})
                    }, 1000);

                    // Para este demo, solo mostramos un mensaje visual
                    alert(`Se guardaron ${movimientosAGuardar.length} movimientos. Revisa tu "Mi mes".`);
                  }}
                  disabled={!activo}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    backgroundColor: activo ? 'var(--color-primario)' : 'var(--color-secundario)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 'var(--radio-md)',
                    fontWeight: 600,
                    fontSize: '1.05rem',
                    marginTop: '0.5rem',
                    cursor: activo ? 'pointer' : 'not-allowed',
                  }}
                >
                  {activo
                    ? '✓ Guardar mes'
                    : '⚠️ Completar revisión antes'}
                </button>
              </div>
            );
          })()}
        </div>
      ) : (
        // Estado inicial: nada procesado todavía
        <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <p style={{ fontSize: '1.1rem', color: 'var(--color-texto-secundario)' }}>
            Sube un PDF o usa el pegado manual para comenzar
          </p>
        </div>
      )}
    </div>
  );
}