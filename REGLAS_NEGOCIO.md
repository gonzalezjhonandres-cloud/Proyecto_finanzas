# Reglas de Negocio y Diagnóstico Financiero: Finanzas Claras

Documento oficial de especificación de reglas de negocio, categorías financieras, criterios de cálculo, flujo asistido de importación y análisis de resiliencia socioeconómica para la aplicación **Finanzas Claras**.

---

## Historial de Cambios

| Versión | Fecha | Tipo de Cambio | Justificación y Detalle |
| :--- | :--- | :--- | :--- |
| **v1.2** | 2026-11-26 | Incorporación de funcionalidad | • **Flujo asistido de importación de movimientos:** Se formaliza el proceso estructurado en seis etapas (`RECIBIR`, `REDUCIR DATOS`, `CLASIFICAR`, `VERIFICAR`, `RESUMIR`, `REVISAR Y APROBAR`) con supervisión y control humano exclusivo.<br>• **Sanitización de privacidad:** Enmascaramiento obligatorio (`***`) de secuencias de 6 o más dígitos para proteger números de cuentas, tarjetas o documentos de identidad.<br>• **Motor de clasificación determinista:** Tabla explícita de reglas fijas por palabras clave (sin IA externa) con tratamiento riguroso del estado `PENDIENTE` ante ambigüedades.<br>• **Cuatro controles de integridad estricta:** Validación cruzada de conteo de líneas, unicidad de IDs, coincidencia de IDs únicos y balance exacto de sumas frente al extracto.<br>• **Principio de custodia y bloqueo de persistencia:** Prohibición de persistir datos si existen discrepancias o pendientes, y prohibición de forzar cuadres artificiales.<br>• **Análisis de resiliencia de importación:** Evaluación detallada de contingencias («¿A quién le puede fallar?») por formatos delimitadores, ambigüedades de extracto, transferencias entre cuentas propias y redondeos bancarios. |
| **v1.1** | 2026-11-26 | Actualización de negocio | • **Subcategoría visible del Colchón:** Se establece que dentro de «Ahorro e inversión», el fondo de emergencia («colchón») debe ser una subcategoría claramente diferenciada del resto de ahorros (metas futuras, inversiones).<br>• **Métrica de Meses de Cobertura:** Se incorpora la fórmula de cobertura ($\text{Colchón Acumulado} / \text{Gastos Esenciales}$) y su interpretación empática y constructiva (sin juzgar si el valor es 0 meses).<br>• **Análisis de resiliencia del Colchón:** Se analiza detalladamente a quién le puede fallar esta métrica (gastos esenciales estacionales/variables, hogares sin margen de ahorro, uso reciente de la reserva por emergencia).<br>• **Copywriting empático:** Se añaden los textos que el usuario visualiza respecto a su colchón de emergencia, preservando el aviso legal obligatorio. |
| **v1.0** | 2026-11-25 | Versión inicial | Definición base de categorías (Esenciales, Ahorro e Inversión, Disfrute, Imprevistos), motor de diagnóstico 50/30/20, saldo libre, alerta de déficit, estados y análisis inicial de resiliencia socioeconómica. |

---

## 1. Propósito y Filosofía del Negocio

El objetivo de **Finanzas Claras** es ofrecer a cualquier persona u hogar un instrumento accesible, libre de juicios de valor y fácil de entender para monitorear sus flujos mensuales (ingresos y gastos) y recibir un diagnóstico de su balance financiero.

Dado que la realidad socioeconómica es heterogénea (familias con ingresos bajos, medios y altos, trabajadores informales e independientes), las reglas aquí plasmadas establecen una guía referencial basada en la regla general de finanzas personales 50/30/20, reconociendo explícitamente sus límites y casos en los que esta regla estándar puede no ajustarse a la realidad del usuario.

Asimismo, la aplicación adopta un **principio fundamental de autonomía y custodia humana de los datos**: los algoritmos asisten y organizan, pero la persona usuaria siempre tiene el control final, aprueba cada clasificación y valida la coherencia con su realidad antes de guardar la información.

---

## 2. Datos Mínimos Requeridos

De acuerdo con las políticas estrictas de privacidad del proyecto (definidas en `AGENTS.md`), la aplicación opera únicamente con información agregada de movimientos y **no solicita ni almacena datos personales sensibles ni financieros bancarios** (nombres completos, números de cédula, bancos, cuentas o tarjetas).

Para que el motor de diagnóstico y los controles operen de forma confiable en un período mensual seleccionado, se requiere:

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| **ID** | Texto / Numérico único | Sí | Identificador único del movimiento dentro del lote o período. |
| **Fecha** | Fecha (`YYYY-MM-DD`) | Sí | Permite asociar el movimiento al mes y año calendario de análisis. |
| **Tipo** | Enum (`Ingreso`, `Gasto`) | Sí | Clasificación primaria del flujo. |
| **Categoría** | Enum | Sí | Clasificación funcional del movimiento (ver Sección 3). |
| **Subcategoría / Destino** | Enum (opcional/asociado) | Condicional | Para la categoría «Ahorro e inversión», se distingue entre **Colchón (Emergencias)** y **Metas / Inversión** para el cálculo de cobertura. |
| **Monto / Valor** | Numérico positivo (`> 0`) | Sí | Valor monetario de la transacción. |
| **Descripción** | Texto (opcional/sanitizado) | No | Detalle o nota de referencia, sujeta a enmascaramiento de privacidad. |

> **Condición de entrada del cálculo:** 
> - Si un mes no tiene **ningún ingreso registrado** (`Total Ingresos = 0`), el diagnóstico general entra en estado **PENDIENTE**.

---

## 3. Taxonomía y Categorías de Movimientos

### 3.1. Ingresos
Flujos de dinero que entran al hogar durante el mes (salarios, honorarios, ventas informales, remesas, transferencias o subsidios).
- No se subdividen obligatoriamente en la Versión 1 para mantener la simplicidad y privacidad.

---

### 3.2. Gastos

Los gastos se agrupan en cuatro categorías funcionales principales, con un desglose explícito en la categoría de ahorro:

#### 1. Esenciales
Gastos indispensables para la supervivencia, la dignidad básica, la continuidad laboral y el cumplimiento de compromisos adquiridos.
- **Subgrupos incluidos:**
  - **Vivienda:** Arriendo o cuota de crédito hipotecario, administración.
  - **Mercado:** Alimentos, artículos de aseo e higiene personal y del hogar.
  - **Transporte:** Pasajes de transporte público, gasolina, mantenimiento indispensable, tarifas de movilidad cotidiana.
  - **Servicios:** Agua, luz, gas, internet, telefonía móvil.
  - **Salud:** Medicamentos recurrentes, copagos, citas médicas esenciales, seguro de salud.
  - **Deudas:** Cuotas mínimas u obligatorias de créditos de consumo, tarjetas de crédito, libranzas o préstamos personales/familiares.

#### 2. Ahorro e Inversión («Págate Primero»)
Recursos que se reservan activamente antes de gastar en disfrute o que se destinan a la construcción de patrimonio o resiliencia futura.
Para garantizar la protección del hogar, esta categoría se subdivide de forma visible y clara en:

- **2.1. Colchón (Fondo de Emergencia):**
  - Recursos destinados exclusiva y deliberadamente a crear una red de seguridad ante eventualidades graves (pérdida de empleo, caída drástica de ingresos o imprevistos de gran escala).
  - Esta subcategoría alimenta directamente el indicador de **Meses de Cobertura del Colchón**.
- **2.2. Metas e Inversión:**
  - Ahorro para objetivos específicos programados (educación futura, cuota inicial de vivienda, viajes planeados).
  - Aportes a fondos de pensiones voluntarias, fondos de inversión colectiva o cuentas remuneradas de largo plazo.

#### 3. Disfrute
Gastos orientados al bienestar emocional, ocio, entretenimiento, pasatiempos y estilo de vida. No comprometen la subsistencia inmediata.
- **Conceptos incluidos:**
  - Salidas a comer, restaurantes, domicilios de placer.
  - Cine, conciertos, entretenimiento, plataformas de streaming, suscripciones no esenciales.
  - Ropa no indispensable, compras de impulso, pasatiempos, salidas recreativas.

#### 4. Imprevistos
Erogaciones urgentes, no programadas y sobrevenidas que ocurren durante el mes y que no forman parte del costo de vida habitual.
- **Conceptos incluidos:**
  - Reparación urgente del hogar (fuga de agua, daño eléctrico).
  - Arreglo mecánico imprevisto del vehículo de trabajo/transporte.
  - Emergencia médica o veterinaria no cubierta.
  - Pérdida, robo o reemplazo forzoso de herramientas de trabajo.

---

### 3.3. Análisis de Resiliencia en la Categorización ("A quién le puede fallar la clasificación")

| Categoría / Subcategoría | Casos de Borde / Perfiles a quienes les puede fallar | Cómo debe interpretarse o mitigarse |
| :--- | :--- | :--- |
| **Esenciales (Deudas)** | **Hogares sobreendeudados:** Incluir la cuota de deudas dentro de "Esenciales" puede hacer que esta categoría supere rápidamente el 70 % u 80 % del ingreso en hogares de ingresos medios y bajos. | Aunque la deuda es una obligación legal ineludible (esencial en el corto plazo para evitar cobros jurídicos), no es un costo de vida operativo. El usuario debe ver desglosado qué parte de sus esenciales es subsistencia pura y qué parte es carga financiera. |
| **Esenciales (Vivienda/Servicios)** | **Hogares en arriendo informal o con servicios compartidos:** En inquilinatos o viviendas familiares, el pago de servicios y arriendo se hace a menudo por cuotas variables o de manera conjunta. | El sistema debe admitir registros parciales de gastos sin exigir montos fijos mensuales. |
| **Ahorro: Colchón vs. Metas** | **Hogares que ahorran sin etiquetar el propósito:** Usuarios que guardan dinero en una sola cuenta sin diferenciar emergencia de ahorro para compras. | Si el usuario no especifica, el sistema debe facilitar la categorización por defecto hacia "Colchón" para priorizar la protección antes del consumo diferido. |
| **Ahorro e Inversión General** | **Hogares de subsistencia / Salario mínimo:** Exigir o esperar que ahorren el 20 % cuando el 90 % del ingreso se va en comida y arriendo genera frustración y culpa indebida. | El diagnóstico debe reconocer cualquier ahorro (incluso del 1 % o 5 %) como un logro significativo, sin penalizar agresivamente si el hogar está en déficit estructural de ingresos. |
| **Imprevistos vs. Disfrute** | **Gastos difusos:** Una comida comprada fuera de casa porque se dañó la nevera o por una emergencia de tiempo laboral prolongado puede registrarse equivocadamente como "Disfrute". | Debe aclararse en la guía al usuario que si el gasto obedeció a una emergencia no planificada, se marque como "Imprevisto". |

---

## 4. Regla del Diagnóstico – Versión 1

### 4.1. Marco de Referencia (Regla 50 / 30 / 20)
La evaluación mensual compara los gastos acumulados contra el **Total de Ingresos del Mes**:

1. **Esenciales:** Meta de gasto de **hasta el 50 %** de los ingresos.
2. **Disfrute:** Límite máximo sugerido de **hasta el 30 %** de los ingresos.
3. **Ahorro e Inversión (Colchón + Metas/Inversión):** Meta deseada de **al menos el 20 %** de los ingresos.
4. **Saldo Libre:** Diferencia neta del mes:
   $$\text{Saldo Libre} = \text{Total Ingresos} - \text{Total Gastos (Esenciales + Disfrute + Ahorro + Imprevistos)}$$

---

### 4.2. Métrica Complementaria de Resiliencia: Meses de Cobertura del Colchón

Para medir la capacidad de resistencia del hogar ante eventos imprevistos o pérdida de ingresos, la aplicación calcula los **Meses de Cobertura del Colchón**:

$$\text{Meses de Cobertura} = \frac{\text{Colchón Acumulado}}{\text{Gastos Esenciales Mensuales}}$$

#### Criterios de Aplicación y Cálculo:
1. **Colchón Acumulado:** Suma acumulada histórica de los montos registrados en la subcategoría *Colchón (Fondo de Emergencia)* a lo largo del tiempo (menos retiros o imprevistos atendidos con este fondo).
2. **Gastos Esenciales Mensuales:**
   - En la Versión 1, corresponde a la suma de los gastos clasificados como **Esenciales** en el mes evaluado.
   - Si no hay gastos esenciales registrados en el mes actual (`Esenciales = 0`), la métrica se reporta como no disponible o se solicita el registro de gastos básicos para poder estimarla.
3. **Tratamiento Empático del Cero ($0 \text{ meses}$):**
   - Si la persona no tiene colchón acumulado o su valor es $0$, **bajo ninguna circunstancia se le muestra una alerta roja punitiva, reproche ni juicio de culpabilidad**.
   - Se presenta como un punto de partida neutral y motivador: toda persona empieza desde cero y cada aporte, sin importar el monto, suma a su tranquilidad.

#### Escala Referencial Orientativa (Sin calificar peyorativamente):
- **$0 \text{ meses}$:** Punto de partida. La meta inmediata es crear el hábito del primer aporte.
- **Menor a $1 \text{ mes}$:** Colchón en construcción inicial. Cualquier ahorro ya amortigua pequeñas sorpresas.
- **De $1 \text{ a } 3 \text{ meses}$:** Nivel de protección básica. Brinda margen de maniobra ante imprevistos comunes.
- **De $3 \text{ a } 6 \text{ meses}$:** Nivel de cobertura recomendado estándar (ideal para empleados formales).
- **Más de $6 \text{ meses}$:** Alta solidez y resiliencia financiera (especialmente valioso para personas independientes, emprendedores o familias con alta dependencia económica).

---

### 4.3. Estados del Diagnóstico Mensual

El motor de diagnóstico evalúa el período y asigna uno de los siguientes estados:

| Estado | Condición Lógica | Significado del Diagnóstico |
| :--- | :--- | :--- |
| **PENDIENTE** | $\text{Total Ingresos} = 0$ | No hay ingresos registrados en el mes. No es posible calcular porcentajes ni determinar salud financiera relativa. |
| **ALERTA DE DÉFICIT** | $\text{Saldo Libre} < 0$ | Los gastos totales del mes superaron los ingresos del mes. El hogar está consumiendo ahorros previos o endeudándose para cubrir el mes. |
| **DESBALANCE DE GASTOS** | $\text{Saldo Libre} \ge 0$ pero: <br> • $\text{Esenciales} > 50\%$ o <br> • $\text{Disfrute} > 30\%$ o <br> • $\text{Ahorro} < 20\%$ | El mes cierra con saldo positivo o en cero, pero la distribución difiere de la referencia estándar (ej. alta concentración en esenciales o bajo ahorro). |
| **SALUDABLE / EQUILIBRADO** | $\text{Saldo Libre} \ge 0$ y: <br> • $\text{Esenciales} \le 50\%$ y <br> • $\text{Disfrute} \le 30\%$ y <br> • $\text{Ahorro} \ge 20\%$ | La distribución de los recursos cumple o supera las metas de equilibrio financiero 50/30/20. |

---

### 4.4. Reglas Específicas de Cálculo

1. **Porcentajes sobre Ingreso:**
   - $\% \text{ Esenciales} = \frac{\text{Gasto Esenciales}}{\text{Total Ingresos}} \times 100$
   - $\% \text{ Disfrute} = \frac{\text{Gasto Disfrute}}{\text{Total Ingresos}} \times 100$
   - $\% \text{ Ahorro e Inversión} = \frac{\text{Gasto Ahorro Total (Colchón + Metas)}}{\text{Total Ingresos}} \times 100$
   - $\% \text{ Imprevistos} = \frac{\text{Gasto Imprevistos}}{\text{Total Ingresos}} \times 100$
2. **Impacto de Imprevistos en la Versión 1:**
   - Los imprevistos no tienen un porcentaje asignado a priori (su meta ideal es 0 %, pero son inevitables).
   - Se restan directamente del Saldo Libre mensual.
   - Si un imprevisto causa que el Saldo Libre sea menor a 0, se emite la **Alerta de Déficit**, pero el sistema resalta que la causa raíz fue un hecho sobrevenido puntual.

---

## 5. Flujo de Importación Asistida de Movimientos del Mes

Para facilitar la incorporación masiva de movimientos mensuales sin comprometer la privacidad ni la rigurosidad financiera, la aplicación implementa un proceso en seis etapas bajo supervisión y control humano exclusivo.

### 5.1. Tabla General de las Seis Etapas

| Etapa | Entrada | Salida | Responsable |
| :--- | :--- | :--- | :--- |
| **1. RECIBIR** | Texto en bruto pegado por la persona (`ID; fecha; descripción; valor`) y datos de control declarados del extracto (total movimientos, total ingresos, total gastos). | Lote preliminar de registros estructurados y parámetros de control registrados en memoria. | **Persona usuaria** (ingreso de datos) / **Sistema** (recepción y parseo sintáctico). |
| **2. REDUCIR DATOS** | Registros estructurados con descripciones originales de los movimientos. | Registros con secuencias $\ge 6$ dígitos enmascaradas (`***`) y advertencia visual de revisión para nombres propios o comerciales. | **Sistema** (enmascaramiento automático de números) / **Persona usuaria** (edición de nombres). |
| **3. CLASIFICAR** | Registros sanitizados con descripciones y montos. | Registros enriquecidos con `Tipo` (`Ingreso`/`Gasto`), `Categoría`, `Subcategoría` (si aplica), palabra clave coincidente, o estado `PENDIENTE`. | **Sistema** (aplicación de reglas deterministas fijas sin IA externa). |
| **4. VERIFICAR** | Lote de movimientos clasificados y datos de control declarados por la persona. | Diagnóstico de integridad de cuatro controles (A, B, C, D) con indicador visual Verde (conforme) o Rojo (discrepancia detallada). | **Sistema** (cálculo de validaciones cruzadas). |
| **5. RESUMIR** | Movimientos clasificados y validados. | Agrupación de totales por categoría y subcategoría, acompañada de la lista explícita de IDs que componen cada monto. | **Sistema** (cálculo y trazabilidad agregada). |
| **6. REVISAR Y APROBAR** | Pantalla de revisión interactiva con controles, resumen, clasificación y opción de edición manual reactiva. | Persistencia definitiva de los movimientos en el almacenamiento de la aplicación. | **Persona usuaria** (revisión, corrección y clic de confirmación). |

---

### 5.2. Reglas Detalladas por Etapa

#### Etapa 1: RECIBIR
1. **Área de Texto y Formato de Entrada:**
   - La persona pega el texto de sus transacciones en un área de texto multilínea, donde cada línea representa exactamente un movimiento con el delimitador punto y coma (`;`):
     $$\text{ID}; \text{ fecha}; \text{ descripción}; \text{ valor}$$
   - Ejemplo de línea válida: `MOV-101; 2026-11-05; Supermercado La 14 compra quincena; 185000`
2. **Datos de Control Declarados del Extracto:**
   - Para garantizar que el texto copiado coincide fielmente con el documento bancario u origen, la persona debe ingresar tres cifras de control extraídas de su extracto:
     - **(a) Cantidad total de movimientos declarada** (número entero positivo).
     - **(b) Total de ingresos declarado** (monto monetario acumulado).
     - **(c) Total de gastos declarado** (monto monetario acumulado).

#### Etapa 2: REDUCIR DATOS (Privacidad y Sanitización)
1. **Enmascaramiento Automático de Secuencias Numéricas:**
   - Antes de cualquier procesamiento, categorización o persistencia, el sistema escanea el campo `descripción` de cada movimiento y reemplaza toda secuencia continua de seis (6) o más dígitos por asteriscos triples (`***`):
     - Expresión regular de sustitución: `\b\d{6,}\b` (o secuencias continuas de dígitos $\ge 6$).
     - *Objetivo:* Evitar que se almacenen números de cuenta de ahorros/corriente, números de tarjetas de crédito o débito, códigos de seguridad o números de documentos de identidad (cédulas).
2. **Advertencia Obligatoria de Nombres Propios:**
   - La pantalla de revisión debe mostrar un aviso visible y claro:
     > **Aviso de privacidad:** *«Hemos protegido automáticamente los números extensos detectados (posibles cuentas o identificaciones). Recuerda revisar que las descripciones no incluyan nombres propios de personas o datos privados que no desees guardar. Puedes editar directamente cualquier texto antes de continuar.»*
3. **Edición Manual Directa:** La persona usuaria puede modificar el texto de la descripción directamente en la tabla antes de aprobar.

#### Etapa 3: CLASIFICAR (Reglas Deterministas sin IA Externa)
1. **Principio Determinista y Transparente:**
   - La clasificación se efectúa estrictamente mediante comparación de texto contra una tabla fija de palabras clave predefinidas en la aplicación, garantizando predictibilidad, privacidad y ausencia de costos o latencias por llamadas a servicios externos de inteligencia artificial.
2. **Metadatos Almacenados por Movimiento:**
   - Cada movimiento evaluado genera y conserva:
     - `ID` del movimiento.
     - `Tipo`: `Ingreso` o `Gasto`.
     - `Categoría`: `Esenciales`, `Ahorro e inversión`, `Disfrute`, `Imprevistos` o `Ingreso`.
     - `Subcategoría`: Si aplica (ej. `Colchón (Emergencias)` o `Metas / Inversión` dentro de Ahorro; `Salud`, `Vivienda`, etc., dentro de Esenciales).
     - `Palabra clave / Patrón`: El término exacto que disparó la regla de clasificación.
3. **Regla de Ambigüedad o Ausencia:**
   - Si ninguna palabra clave coincide con la descripción, o si coinciden dos o más palabras clave pertenecientes a categorías o tipos distintos (conflicto), el estado de la fila se marca como **`PENDIENTE`**.
   - **Regla estricta:** La aplicación **nunca fuerza una categoría por aproximación o azar**. La persona usuaria debe asignar manualmente la categoría adecuada en la interfaz.
4. **Diccionario Oficial de Palabras Clave y Reglas Fijas:**

| Patrón / Palabra Clave | Tipo | Categoría | Subcategoría | Justificación / Ejemplo |
| :--- | :--- | :--- | :--- | :--- |
| `fondo de emergencia`, `colchón`, `reserva emergencia` | Gasto | Ahorro e inversión | Colchón (Emergencias) | Reserva deliberada para contingencias (*obligatorio*). |
| `farmacia`, `droguería`, `medicamento`, `consulta médica`, `eps`, `prepagada`, `laboratorio`, `odontolog` | Gasto | Esenciales | Salud | Cuidados de salud indispensables (*obligatorio*). |
| `urgencia`, `grúa`, `cerrajería`, `plomería urgente`, `reparación urgente`, `choque` | Gasto | Imprevistos | No aplica | Eventualidad urgente no programada (*obligatorio*). |
| `nómina`, `salario`, `sueldo`, `honorarios`, `pago quincena`, `pensión`, `comisión venta` | Ingreso | Ingreso | No aplica | Remuneraciones laborales o profesionales. |
| `arriendo`, `alquiler`, `hipoteca`, `administración edificio`, `canon` | Gasto | Esenciales | Vivienda | Costo de habitación indispensable. |
| `supermercado`, `mercado`, `carnicería`, `panadería`, `fruver`, `víveres`, `éxito`, `jumbo`, `carulla`, `d1`, `ara`, `olímpica` | Gasto | Esenciales | Mercado | Alimentos e insumos básicos del hogar. |
| `gasolina`, `combustible`, `metro`, `transmilenio`, `bus`, `peaje`, `taxi`, `uber`, `didi`, `pasajes` | Gasto | Esenciales | Transporte | Movilidad básica cotidiana. |
| `acueducto`, `energía`, `agua`, `luz`, `gas natural`, `internet`, `telefonía`, `claro`, `tigo`, `movistar`, `epm`, `enel` | Gasto | Esenciales | Servicios | Servicios públicos domiciliarios y conectividad. |
| `cuota crédito`, `tarjeta crédito`, `banco cuota`, `préstamo`, `libranza` | Gasto | Esenciales | Deudas | Compromisos crediticios y financieros. |
| `fiducia`, `fondo inversión`, `cdt`, `ahorro vivienda`, `acciones`, `aportes voluntarias` | Gasto | Ahorro e inversión | Metas / Inversión | Ahorro patrimonial o metas programadas a largo plazo. |
| `restaurante`, `café`, `cafetería`, `bar`, `cerveza`, `domicilios`, `cine`, `concierto`, `spotify`, `netflix`, `hbo`, `prime`, `ropa`, `salida` | Gasto | Disfrute | No aplica | Bienestar, esparcimiento y ocio. |

#### Etapa 4: VERIFICAR (Cuatro Controles de Integridad)
Antes de permitir cualquier confirmación, el sistema ejecuta de manera automática cuatro validaciones matemáticas cruzadas:

- **Control A: Cantidad de Registros**
  - Condición: $\text{Líneas parseadas en la entrada} = \text{Cantidad de movimientos declarada}$.
  - Falla: Indica que faltan líneas por copiar o se copiaron líneas en blanco/adicionales.
- **Control B: Unicidad de Identificadores**
  - Condición: Cada `ID` presente en el lote debe ser único. Ningún `ID` puede repetirse ($\text{Frecuencia}(ID) = 1$ para todo ID).
  - Falla: Indica transacciones duplicadas o colisión de códigos en la entrada.
- **Control C: Coincidencia de Identificadores Únicos**
  - Condición: $\text{Conteo de IDs únicos} = \text{Cantidad de movimientos declarada}$.
  - Falla: Refuerza la detección de inconsistencias entre la cantidad física procesada y la declarada.
- **Control D: Balance Aritmético Exacto de Importes**
  - Condición 1: $\sum \text{Valores de movimientos clasificados como Ingreso} = \text{Total de ingresos declarado}$.
  - Condición 2: $\sum \text{Valores de movimientos clasificados como Gasto} = \text{Total de gastos declarado}$.
  - Falla: Discrepancia en importes. Indica errores en valores, omisión de transacciones o error en los datos de control declarados.

**Presentación Visual de los Controles:**
- **Verde (Conforme):** El control superó la verificación con exactitud.
- **Rojo (Discrepancia):** El control no coincide. Debe desplegar de forma explícita el desglose de la diferencia:
  - *Ejemplo de alerta:* «Discrepancia en Control D (Gastos): Suma calculada: \$1.450.000 \| Declarada en extracto: \$1.500.000 \| Diferencia faltante: -\$50.000».

#### Etapa 5: RESUMIR
1. **Agrupación Transparente:**
   - Presenta los totales calculados por cada categoría y subcategoría funcional.
2. **Trazabilidad Total por Identificador (IDs):**
   - Junto a cada cifra agregada debe mostrarse la lista interactiva de los IDs específicos de donde proviene la suma (ejemplo: *«Esenciales - Mercado: \$450.000 (IDs: MOV-01, MOV-04, MOV-12)»*). Al hacer clic en un ID, el usuario resalta la fila correspondiente en la tabla de detalle.
3. **Principio Deontológico:**
   - El resumen es estrictamente descriptivo: **no inventa causas ni hábitos que no estén reflejados en los datos, no formula promesas irreales de ahorro y no emite juicios morales o descalificaciones sobre la persona usuaria**.

#### Etapa 6: REVISAR Y APROBAR
1. **Principio de Custodia Humana:**
   - Ningún dato se inserta o persiste en la base de datos hasta que la persona usuaria revise conscientemente el resultado y haga clic voluntario en el botón **«Aprobar y Guardar Movimientos»**.
2. **Bloqueo Estricto de Persistencia:**
   - El botón de aprobación permanece **inhabilitado de forma estricta** si:
     - Existe al menos un control en estado **Rojo** (Controles A, B, C o D).
     - Existe al menos una fila con categoría en estado **`PENDIENTE`**.
3. **Recálculo Reactivo e Interactivo:**
   - La pantalla de revisión permite a la persona:
     - Modificar el texto de la descripción.
     - Asignar la categoría o subcategoría correcta a los registros en estado `PENDIENTE`.
     - Reclasificar cualquier categoría si la regla automática propuso algo discordante con su realidad.
     - Corregir el valor monetario o el ID si hubo un error de digitación.
   - Cada cambio realizado por la persona provoca el **recálculo automático e inmediato** de los cuatro controles de integridad y del resumen agregado.
4. **Regla de Integridad Financiera Fundamental:**
   - **La aplicación NUNCA redondea, ajusta ni inventa importes artificialmente** para «hacer cuadrar» los totales. Si hay un centavo de diferencia, debe ser resuelto con la supervisión de la persona usuaria.

---

## 6. Textos y Mensajes de Cara a la Persona Usuaria

### 6.1. Aviso Legal y Deontológico Obligatorio
En todas las pantallas de diagnóstico, resumen mensual, vista de colchón, flujo de importación y reportes debe figurar de manera visible y destacada la siguiente leyenda:

> **«Orientación general, no asesoría financiera. Las decisiones son tuyas.»**

---

### 6.2. Textos Explicativos por Estado del Diagnóstico Mensual

#### Estado: PENDIENTE
- **Título en pantalla:** Diagnóstico en espera de ingresos
- **Texto explicativo:**  
  *«Aún no has registrado ingresos para este mes. Para calcular cómo se distribuyen tus gastos y brindarte un diagnóstico claro, necesitamos que registres al menos un ingreso. Si tus ingresos son variables o los recibes al final del mes, ¡no te preocupes! El diagnóstico se actualizará automáticamente tan pronto agregues tu primer ingreso.»*

#### Estado: ALERTA DE DÉFICIT ($\text{Saldo Libre} < 0$)
- **Título en pantalla:** Alerta: Tus gastos superan tus ingresos este mes
- **Texto explicativo:**  
  *«Este mes has gastado más de lo que ingresó por una diferencia de $[Monto Déficit]. Esto significa que estás recurriendo a ahorros de meses anteriores o utilizando crédito para cubrir la diferencia. Te sugerimos revisar con prioridad tus gastos de disfrute y verificar si se presentaron imprevistos atípicos antes de comprometer más recursos.»*

#### Estado: DESBALANCE – Esenciales Altos ($\text{Esenciales} > 50\%$)
- **Título en pantalla:** Tus gastos esenciales concentran gran parte de tu ingreso
- **Texto explicativo:**  
  *«Tus gastos básicos y compromisos representan el [% Esenciales]% de tus ingresos (la guía referencial sugiere hasta el 50 %). En muchos hogares, los costos de arriendo, comida y servicios superan esta meta por factores del entorno o deudas adquiridas. No te desanimes: mantener el control diario te ayuda a evitar sobrecostos y buscar márgenes poco a poco.»*

#### Estado: DESBALANCE – Disfrute Elevado ($\text{Disfrute} > 30\%$)
- **Título en pantalla:** Oportunidad de ajuste en gastos de disfrute
- **Texto explicativo:**  
  *«El ocio y el bienestar son fundamentales, pero este mes el disfrute representa el [% Disfrute]% de tus ingresos (la guía sugiere un tope de 30 %). Aquí tienes una gran oportunidad: recortar pequeñas compras impulsivas o salidas este mes te permitirá liberar dinero para imprevistos o ahorro personal.»*

#### Estado: DESBALANCE – Ahorro por debajo de la meta ($\text{Ahorro} < 20\%$)
- **Título en pantalla:** Espacio para impulsar tu ahorro
- **Texto explicativo:**  
  *«Has destinado el [% Ahorro]% de tus ingresos a ahorro e inversión este mes (la meta sugerida es del 20 %). Todo monto ahorrado, por pequeño que parezca, construye tu colchón de tranquilidad. Recuerda aplicar la regla de "págate primero": reserva un valor fijo al recibir tus ingresos antes de empezar a gastar.»*

#### Estado: SALUDABLE / EQUILIBRADO
- **Título en pantalla:** ¡Excelente balance financiero este mes!
- **Texto explicativo:**  
  *«Tus finanzas de este mes cumplen con una distribución balanceada: mantuviste tus esenciales dentro del 50 %, disfrutaste de tus logros sin exceder el 30 % y fortaleciste tu futuro con al menos el 20 % en ahorro e inversión. ¡Sigue con este hábito constante!»*

---

### 6.3. Textos Explicativos para la Métrica del Colchón (Fondo de Emergencia)

#### Caso: Colchón = 0 meses (Sin reserva acumulada)
- **Título en pantalla:** Tu colchón de tranquilidad empieza hoy
- **Texto explicativo:**  
  *«Actualmente no cuentas con un fondo de reserva registrado frente a tus gastos esenciales. Construir un colchón toma tiempo y constancia, y todos empezamos desde cero. No te preocupes por la cifra: reservar incluso una pequeña fracción de tu próximo ingreso será el primer gran paso hacia tu tranquilidad financiera.»*

#### Caso: Colchón < 1 mes (En construcción inicial)
- **Título en pantalla:** Paso a paso: construyendo tu primer mes de respaldo
- **Texto explicativo:**  
  *«Tu colchón acumulado cubre aproximadamente [X días / 0.X meses] de tus gastos esenciales. ¡Ya diste el paso más difícil, que es comenzar! Cada aporte que sumes aquí te aleja de la necesidad de endeudarte cuando ocurra un imprevisto.»*

#### Caso: Colchón entre 1 y 3 meses (Protección básica)
- **Título en pantalla:** ¡Cuentas con un respaldo financiero valioso!
- **Texto explicativo:**  
  *«Tu reserva actual cubre [X] meses de tus gastos esenciales. Este fondo te brinda una red de seguridad sólida frente a eventualidades comunes o retrasos temporales de ingresos. Si tus circunstancias lo permiten, una meta sugerida es seguir ampliándolo hacia los 3 a 6 meses.»*

#### Caso: Colchón de 3 a 6 meses o más (Alta solidez)
- **Título en pantalla:** Excelente nivel de resiliencia financiera
- **Texto explicativo:**  
  *«Tu colchón cubre [X] meses de tus gastos esenciales. Este es un nivel de protección muy sólido que te permite afrontar contingencias mayores con calma e independencia. Con esta base asegurada, puedes explorar con mayor confianza tus metas de inversión y proyectos a largo plazo.»*

---

### 6.4. Textos Explicativos para el Flujo de Importación

#### Notificación de Controles Incompletos (Bloqueo de Aprobación)
- **Mensaje:** *«Para poder guardar tus movimientos del mes, es indispensable que todos los controles de verificación se encuentren en verde y que todas las transacciones tengan una categoría definida. Revisa las filas resaltadas y las discrepancias numéricas arriba indicadas.»*

#### Alerta de Registros Pendientes de Categorización
- **Mensaje:** *«Tienes [N] movimientos con categoría pendiente. Por favor selecciona a qué categoría corresponde cada uno para asegurar que tu diagnóstico refleje la realidad.»*

---

## 7. Análisis Profundo de Resiliencia: «¿A quién le puede fallar esta regla?»

La rigurosidad financiera exige no solo diseñar modelos matemáticos lógicos, sino prever de forma realista los casos en que la tecnología o los supuestos fallan ante la diversidad del comportamiento bancario y socioeconómico de los hogares.

### 7.1. A quién le puede fallar el Flujo Asistido de Importación

| Regla / Etapa | Caso de Falla / Circunstancia Límite | Causa Raíz | Acción Mitigadora (Sistema / Persona Usuaria) |
| :--- | :--- | :--- | :--- |
| **Etapa 1: Formato delimitado por `;`** | **Extractos copiados de PDF, Excel o banca móvil con tabuladores, comas o espacios.** | Muchas entidades bancarias exportan en CSV separado por comas (`,`) o texto tabulado, o la persona copia directo del visor PDF sin formato limpio. Si el delimitador no es `;`, el parseo falla. | La interfaz debe ofrecer una instrucción visual con ejemplo claro y un botón de "Vista previa del pegado". Si detecta que no hay ningún punto y coma pero sí tabulaciones, el sistema debe alertar: *«Parece que tus datos usan tabulaciones o comas. Conviértelos al formato ID; fecha; descripción; valor»*. |
| **Etapa 2: Reducción de datos ($\ge 6$ dígitos)** | **Censura accidental de códigos legítimos o fuga de identificaciones cortas.** | a) Un código de referencia de servicio público de 8 dígitos se censura como `***`, dificultando al usuario saber qué factura pagó.<br>b) Nombres de personas con cédulas extranjeras o identificaciones no numéricas no se enmascaran. | La aplicación enmascara los números en memoria para resguardar la privacidad, pero permite al usuario editar la descripción. Se instruye a la persona en la pantalla de revisión que verifique que el texto resultante sea comprensible para ella. |
| **Etapa 3: Clasificación por palabras clave** | **Descripciones bancarias hipergenéricas («Transferencia», «Pago PSE», «Consignación cajero»).** | Los extractos bancarios en Colombia y Latinoamérica frecuentemente ocultan el comercio real bajo textos como «PAGO PSE ACH» o «COMPRA POS». | La regla determinista asigna correctamente el estado **`PENDIENTE`** sin forzar inventos. La persona usuaria reconoce el monto y fecha y selecciona la categoría real en la pantalla interactiva. |
| **Etapa 3: Transferencias entre cuentas propias** | **Movimientos que no son ni gasto real ni ingreso genuino.** | Una persona que mueve \$500.000 de su cuenta de nómina a su cuenta de ahorros en otro banco ve registrado un gasto en un extracto y un ingreso en el otro. Si importa ambos, infla artificialmente sus ingresos y gastos. | Se debe instruir a la persona a no importar transferencias internas entre sus mismas cuentas, o asignarles una opción de exclusión/neutralización para que no alteren el flujo de caja real. |
| **Etapa 4: Control D (Sumas de control)** | **Errores de digitación en los totales declarados del extracto.** | La persona usuaria digita manualmente el total de ingresos o gastos y comete un error tipográfico (ej. pone un cero de más). El Control D se marca en rojo indefinidamente. | El sistema detalla la diferencia monetaria exacta y permite a la persona editar las cifras de control declaradas sin necesidad de volver a pegar todo el texto. |
| **Etapa 4: Control D (Redondeos y Centavos)** | **Discrepancias por centavos o cobros de Gravamen a Movimientos Financieros (4x1000).** | Bancos que desglosan microdébitos de centavos o impuestos financieros que la persona no incluyó en la suma o que truncó en decimales. | El sistema nunca debe redondear automáticamente a espaldas del usuario. Si la diferencia es menor a \$1 peso/unidad, se señala explícitamente para que el usuario verifique si faltó una línea de impuesto o ajuste bancario. |

---

### 7.2. A quién le puede fallar la Métrica del Colchón de Emergencia

| Perfil / Situación | Por qué le puede fallar la métrica | Interpretación y mitigación en la aplicación |
| :--- | :--- | :--- |
| **Gastos esenciales muy variables o estacionales** | En meses con matrículas escolares, renovación de seguros médicos, pago de impuesto predial o alzas en servicios, los gastos esenciales del mes se disparan. Como la fórmula divide entre los esenciales de ese mes, la métrica mostrará una caída abrupta en los "meses de cobertura", sugiriendo erróneamente que el colchón disminuyó. | El sistema debe aclarar que la caída en meses de cobertura obedece a un mes de gasto esencial atípicamente alto y no a una pérdida real del fondo acumulado. |
| **Meses con gastos esenciales inusualmente bajos** | Si en un mes el usuario vivió con familiares, recibió subsidios temporales o postergó el pago de una obligación, los esenciales del mes serán muy pequeños. La fórmula inflará artificialmente los meses de cobertura, dando una falsa sensación de exceso de seguridad. | Se debe recordar al usuario que la cobertura real depende de su costo de vida habitual sostenible y no de un mes excepcionalmente austero. |
| **Ingresos irregulares e independientes (freelancers, comerciantes)** | Los independientes no solo tienen gastos variables, sino meses enteros con ingresos en cero. Para este perfil, 3 meses de colchón pueden resultar insuficientes ante caídas prolongadas de demanda, mientras que la métrica estándar califica 3 meses como "excelente". | Para personas que declaran ingresos fluctuantes, la orientación debe recomendar apuntar a horizontes de cobertura más amplios (6 a 12 meses) de manera flexible. |
| **Hogares sin margen de ahorro estructural (Salario mínimo o subsistencia)** | Familias cuyos ingresos apenas cubren la alimentación y el techo diario no pueden destinar recursos al colchón. Mostrarles un cálculo constante de "0 meses de cobertura" con lenguaje corporativo puede resultar humillante y alienante. | El tono debe ser estrictamente empático, reconociendo que la prioridad número uno es la subsistencia digna, y que el indicador es una herramienta a su favor y no un examen que deban reprobar. |
| **Hogares que acaban de usar su colchón ante una emergencia legítima** | Si un usuario utilizó sus reservas para sortear un despido o una enfermedad reciente, su colchón volverá a 0 o se reducirá drásticamente. Calificar esto como un "desbalance" o riesgo sería contraproducente. | El sistema debe celebrar que el colchón funcionó exactamente para lo que fue creado: evitar deudas ruinosas durante una crisis. La reconstrucción del fondo se plantea como una nueva etapa. |

---

### 7.3. A quién le puede fallar la Regla de Diagnóstico 50/30/20

#### Perfil 1: Hogares de Bajos Ingresos o Salario Mínimo
- **A quién le falla:** Hogares donde el ingreso total mensual cubre con dificultad la canasta básica familiar y el arriendo.
- **Por qué falla la regla:** En este segmento socioeconómico, el gasto en alimentación, arriendo y transporte habitualmente absorbe entre el 70 % y el 90 % del ingreso. Exigirles un 50 % en esenciales y un 20 % en ahorro es matemáticamente inviable en el corto plazo.
- **Interpretación del sistema:** El sistema no califica la situación como "mala gestión del usuario". El diagnóstico destaca que el hogar mantiene sus cuentas cubiertas y sugiere metas progresivas de ahorro micro (ej. 1 % o 2 % del ingreso) en lugar del estándar del 20 %.

#### Perfil 2: Trabajadores Independientes, Informales o de Ingresos Variables
- **A quién le falla:** Personas que cobran por proyectos, comisiones, cosechas o trabajos esporádicos (meses con ingresos muy altos seguidos de meses con ingresos mínimos o nulos).
- **Por qué falla la regla:** En un mes donde no ingresó dinero o ingresó muy poco, el cálculo porcentual arrojará un déficit alarmante o estado PENDIENTE, aunque la persona tenga reservas ahorradas en el banco provenientes de meses anteriores.
- **Interpretación del sistema:** En estos perfiles, el diagnóstico mensual aislado es una foto de liquidez del mes y no de solvencia total. Para la Versión 2 de la app, se recomendará evaluar promedios trimestrales o móviles.

#### Perfil 3: Hogares con Alto Nivel de Endeudamiento
- **A quién le falla:** Personas que destinan entre el 30 % y el 50 % de su ingreso exclusivamente al pago de cuotas de créditos y tarjetas.
- **Por qué falla la regla:** Como las cuotas de crédito están catalogadas en "Esenciales", la categoría de esenciales se desborda por encima del 70 %, asfixiando por completo el ahorro y el disfrute. Si el usuario intenta recortar "esenciales", no puede reducir la cuota del banco de inmediato.
- **Interpretación del sistema:** La alerta visibiliza que la presión proviene del servicio de la deuda y no del gasto operativo diario (comida o servicios). El mensaje motiva la priorización de pago de pasivos costosos como la mejor forma de inversión en el momento.

#### Perfil 4: Meses Atípicos con Eventos de Emergencia (Imprevistos)
- **A quién le falla:** Cualquier persona que en un mes específico enfrente una urgencia médica, un arreglo locativo grave o la reposición de un equipo de trabajo.
- **Por qué falla la regla:** El mes presentará un déficit o un desbalance severo, rompiendo la métrica 50/30/20, a pesar de que el usuario haya sido disciplinado en sus gastos cotidianos.
- **Interpretación del sistema:** El sistema aisla el gasto imprevisto y reconoce que el déficit mensual fue extraordinario, recordando al usuario que para estas contingencias precisamente sirve el colchón de ahorro previo.

---

## 8. Criterios de Aceptación para la Implementación (Backend y Frontend)

1. **Cálculo preciso del Saldo Libre:**
   $\text{Saldo Libre} = \text{Ingresos} - \text{Esenciales} - \text{Disfrute} - \text{Ahorro Total} - \text{Imprevistos}$.
2. **Bandera de Déficit prioritaria:** Si $\text{Saldo Libre} < 0$, la advertencia de déficit tiene prioridad visual sobre los porcentajes de categorías.
3. **Manejo del Cero en Ingresos:** Si $\text{Total Ingresos} = 0$, la aplicación **nunca debe dividir entre cero**; debe responder inmediatamente con estado `PENDIENTE`.
4. **Cálculo de Meses de Cobertura del Colchón:**
   - Si $\text{Gastos Esenciales} = 0$, mostrar indicación de que se requieren gastos esenciales registrados para calcular la cobertura.
   - Si $\text{Colchón Acumulado} = 0$, mostrar $0 \text{ meses}$ con el texto motivador definido en la Sección 6.3 (sin estilos de error o alerta roja punitiva).
5. **Subcategorización visible de Ahorro:** La interfaz debe permitir diferenciar claramente cuándo un aporte de ahorro va al *Colchón (Emergencias)* o a *Metas / Inversión*.
6. **Ejecución de los Cuatro Controles de Importación:**
   - La pantalla de importación debe evaluar y reflejar en tiempo real el estado de los Controles A, B, C y D.
   - El botón «Aprobar y Guardar Movimientos» no debe poder ser presionado si algún control está en Rojo o si restan movimientos en estado `PENDIENTE`.
7. **Regla de No Alteración Artificial:** Bajo ningún escenario el código debe cuadrar sumas mediante registros "fantasmas", redondeos ocultos o asignaciones arbitrarias.
8. **Enmascaramiento de Privacidad:** Toda cadena de 6 o más dígitos continuos en la descripción de un movimiento importado debe sustituirse por `***` antes de persistirse.
9. **Leyenda legal obligatoria:** La frase *«Orientación general, no asesoría financiera. Las decisiones son tuyas.»* debe estar permanentemente visible en todas las pantallas de diagnósticos, importación y métricas.
10. **No inferencia de datos personales:** No se crearán lógicas que supongan estrato social, banco emisor, profesión o identidad del usuario.


---

## Compartir mi mes (agregado el 1 de diciembre de 2026)

Función que comunica el resumen de un mes ya aprobado en tres formatos que dicen lo mismo.

### Ficha de hechos
Es la única fuente. Tiene cinco datos y ninguno más:
1. Mes y año.
2. Total de ingresos del mes.
3. Total de gastos del mes.
4. Saldo libre (ingresos menos gastos).
5. Aporte al colchón en el mes.

No salen de la app las descripciones de los movimientos, los IDs ni ningún dato personal.

### Formatos
- **Tarjeta visual:** las cifras son texto real de la página, no una imagen.
- **Texto alternativo:** transmite los cinco datos a quien no puede ver la tarjeta, sin describir adornos.
- **Guion de audio:** siempre visible como transcripción. Objetivo de unos 20 segundos; la duración se mide al reproducir, no se supone.

### Regla de consistencia
Los cinco datos aparecen con el mismo valor en los tres formatos. Un dato ausente o con otro valor es NO COINCIDE. Una cifra que no está en la ficha (una meta, una comparación) tampoco se acepta: lo que no está en la ficha no se afirma.

### Procedencia
Etiqueta visible: «Resumen preparado con apoyo de IA y revisado por una persona». Se registra qué generó la app, si una persona editó los textos, cómo se midió el audio, quién revisó (solo iniciales) y la fecha.

### Límites
- Sin fotos ni nombres de personas, sin logos de bancos o marcas.
- El audio usa la voz sintética del navegador. No se imita la voz de ninguna persona.
- La app no publica nada: solo permite copiar los textos e imprimir la tarjeta.
- Tono que no juzga a la persona.

### Aprobación humana
«Aprobar para compartir» queda bloqueado mientras haya un NO COINCIDE, una cifra ajena a la ficha, o falte quién revisó.

### A quién le puede fallar
- A quien no ve la tarjeta, si el texto alternativo no trae los cinco datos.
- A quien no oye el audio, si el guion no está a la vista.
- A quien quiere compartir su avance sin mostrar cifras exactas: esta versión siempre las muestra.
