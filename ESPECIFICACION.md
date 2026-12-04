# Especificación Técnica de Arquitectura: Finanzas Claras

Documento rector de arquitectura de software, modelo de datos, capa de acceso a datos, contratos de API, pipeline de importación asistida, especificación de componentes y plan de trabajo técnico para el desarrollo de la aplicación web **Finanzas Claras**.

---

## Historial de Cambios

| Versión | Fecha | Tipo de Cambio | Justificación y Detalle |
| :--- | :--- | :--- | :--- |
| **v1.2** | 2026-11-26 | Incorporación de funcionalidad y adaptación a Modo Local | • **Flujo asistido de importación de movimientos:** Especificación técnica del pipeline modular de seis etapas (`recibirMovimientos`, `reducirDatos`, `clasificarMovimientos`, `verificarIntegridad`, `resumirMovimientos`, `aprobarYGuardar`) con firmas TypeScript estrictas y principio de custodia humana.<br>• **Sanitización automática de privacidad:** Regla estricta de enmascaramiento con `***` para secuencias numéricas continuas $\ge 6$ dígitos en descripciones.<br>• **Motor de clasificación determinista:** Reglas fijas basadas en diccionario de palabras clave sin IA externa, con estado `PENDIENTE` ante ambigüedades y registro del patrón detonante.<br>• **Cuatro controles de integridad estricta:** Lógica de evaluación para Control A (cantidad de líneas), Control B (unicidad de IDs), Control C (conteo de IDs únicos) y Control D (balance de sumas de ingresos y gastos) con estados Verde/Rojo y desglose cuantitativo de diferencias.<br>• **Capa de Acceso a Datos Desacoplada (DAL):** Definición de la interfaz `RepositorioMovimientos` y su implementación en memoria/local (`RepositorioLocal`) para la **Etapa 1: Modo Local de Demostración** (sin Supabase, sin login), garantizando su reemplazo transparente por `RepositorioSupabase` en la Etapa 2.<br>• **Especificación de Pantallas:** Especificación de las vistas «Importar», «Revisar y aprobar» y «Mi mes», junto a los componentes de semáforos de control y tablas interactivas.<br>• **Actualización del Plan Técnico:** Incorporación de tareas específicas para el pipeline de importación, DAL local y suite de pruebas asociadas. |
| **v1.1** | 2026-11-26 | Actualización técnica (Alineación con REGLAS_NEGOCIO.md v1.1) | • **Subcategoría visible en Ahorro:** Incorporación del campo `subcategoria` en el esquema DDL y esquemas Zod para diferenciar `COLCHON` (Fondo de Emergencia) de `METAS_INVERSION`.<br>• **Métrica de Meses de Cobertura:** Integración en `calcularDiagnostico` de la fórmula de cobertura ($\text{Colchón Acumulado} / \text{Gastos Esenciales}$), tratamiento de divisiones por cero y manejo empático/no punitivo del estado en ceros ($0 \text{ meses}$).<br>• **Actualización de Contratos de API:** Inclusión de `subcategoria` en `/api/movimientos` y del objeto `colchon` en `/api/diagnostico`.<br>• **Especificación de Frontend:** Adaptación del formulario de registro con selector de propósito de ahorro y tarjeta de resiliencia del Colchón en el Dashboard. |
| **v1.0** | 2026-11-25 | Versión inicial | Definición base de la arquitectura en tres capas, esquema relacional DDL en PostgreSQL, contratos de API REST, firma de `calcularDiagnostico` (regla 50/30/20) y plan de trabajo técnico inicial. |

---

## 1. Arquitectura del Sistema en Tres Capas y Modo Local

La solución sigue un patrón de arquitectura limpia desacoplada en tres capas bien definidas, optimizada para la escalabilidad, la seguridad y el principio de sustitución de Liskov.

```mermaid
graph TD
    subgraph Frontend ["Capa de Frontend (Next.js App Router)"]
        UI_Importar["Pantalla «Importar» (Texto plano + Controles del extracto)"]
        UI_Revision["Pantalla «Revisar y aprobar» (Semáforos, Edición y Resumen)"]
        UI_MiMes["Pantalla «Mi mes» (KPIs, Colchón y Diagnóstico 50/30/20)"]
        UI_Auth["Pantalla Autenticación (Etapa 2)"]
    end

    subgraph Backend ["Capa de Backend (Next.js Route Handlers y Módulos de Dominio)"]
        PipelineImportacion["Pipeline de Importación (6 Etapas Puras)"]
        EngineDiagnostico["Módulo calcularDiagnostico"]
        DAL_Interface["Interfaz: RepositorioMovimientos (DAL)"]
    end

    subgraph Persistencia ["Capa de Persistencia Desacoplada"]
        RepoLocal["RepositorioLocal (Etapa 1: Demostración Local en Memoria / Almacenamiento Local)"]
        RepoSupabase["RepositorioSupabase (Etapa 2: PostgreSQL + RLS + Supabase Auth)"]
    end

    Frontend -->|Interacción / Estado| PipelineImportacion
    Frontend -->|Visualización| EngineDiagnostico
    PipelineImportacion -->|Guardar lote validado| DAL_Interface
    EngineDiagnostico -->|Consulta de datos del mes e histórico| DAL_Interface
    DAL_Interface -.->|Etapa 1: Modo Local| RepoLocal
    DAL_Interface -.->|Etapa 2: Nube| RepoSupabase
```

### 1.1. Estrategia de Etapa 1: Modo Local de Demostración
Conforme al mandato de `AGENTS.md` (Sección 6):
- **Entorno de ejecución:** La aplicación corre de forma 100 % local en el computador, sin necesidad de conectarse a Supabase ni de requerir inicio de sesión obligatorio.
- **Datos ficticios de prueba:** Opera enteramente con datos ficticios para demostrar de principio a fin los flujos de importación, verificación, diagnóstico y resiliencia.
- **Aislamiento por Repositorio:** Toda interacción de lectura y escritura se efectúa a través de la interfaz abstracta `RepositorioMovimientos`. En la Etapa 1 se inyecta `RepositorioLocal` (almacenamiento en memoria o almacenamiento web local estructurado). En la Etapa 2, este repositorio se sustituye por `RepositorioSupabase` sin alterar en lo absoluto las pantallas, controladores ni la lógica de negocio.

### 1.2. Proyección de Etapa 2: Arquitectura en la Nube
- **Datos:** PostgreSQL en Supabase con Row Level Security (RLS) mandatorio donde `auth.uid() = user_id`.
- **Backend:** Next.js Route Handlers autenticados mediante `@supabase/ssr` sin exponer la llave de servicio (*Service Role Key*).
- **Frontend y Despliegue:** Next.js (App Router) en español, accesible (WCAG AA), versionado en GitHub y desplegado en Vercel.

---

## 2. Capa de Acceso a Datos Desacoplada (Data Access Layer - DAL)

Para permitir que el sistema funcione en **Modo Local (Etapa 1)** y migre a **Supabase (Etapa 2)** sin retrabajos en frontend ni backend, se especifica el contrato de repositorio de movimientos.

### 2.1. Definición de Tipos de Dominio

```typescript
export type TipoMovimiento = 'INGRESO' | 'GASTO';

export type CategoriaMovimiento =
  | 'INGRESO'
  | 'ESENCIALES'
  | 'AHORRO_INVERSION'
  | 'DISFRUTE'
  | 'IMPREVISTOS';

export type SubcategoriaMovimiento =
  | 'COLCHON'
  | 'METAS_INVERSION'
  | 'SALUD'
  | 'VIVIENDA'
  | 'MERCADO'
  | 'TRANSPORTE'
  | 'SERVICIOS'
  | 'DEUDAS';

export interface EntidadMovimiento {
  id: string; // Identificador único (proporcionado en importación o UUID)
  fecha: string; // Formato YYYY-MM-DD
  tipo: TipoMovimiento;
  categoria: CategoriaMovimiento;
  subcategoria: SubcategoriaMovimiento | null;
  monto: number;
  descripcion: string;
  createdAt?: string;
  updatedAt?: string;
}

export type NuevoMovimientoDTO = Omit<EntidadMovimiento, 'createdAt' | 'updatedAt'>;
```

### 2.2. Contrato de la Interfaz del Repositorio

```typescript
export interface RepositorioMovimientos {
  /**
   * Obtiene todos los movimientos registrados para un mes y año dados.
   */
  obtenerPorPeriodo(mes: number, anio: number): Promise<EntidadMovimiento[]>;

  /**
   * Guarda un lote completo de movimientos verificados (operación transaccional o atómica).
   */
  guardarLote(movimientos: NuevoMovimientoDTO[]): Promise<EntidadMovimiento[]>;

  /**
   * Registra un movimiento individual.
   */
  crear(movimiento: NuevoMovimientoDTO): Promise<EntidadMovimiento>;

  /**
   * Elimina un movimiento por su ID único.
   */
  eliminar(id: string): Promise<boolean>;

  /**
   * Calcula el acumulado histórico del Colchón (subcategoría COLCHON) hasta una fecha de corte opcional.
   */
  obtenerHistoricoColchon(fechaCorte?: string): Promise<number>;
}
```

### 2.3. Implementaciones del Repositorio

1. **`RepositorioLocal` (Etapa 1 - Local / Demostración):**
   - Reside en `lib/dal/repositorioLocal.ts`.
   - Mantiene los datos en memoria reactiva o en `localStorage` del navegador estructurado bajo la clave `finanzas_claras_movimientos_local`.
   - Se precarga automáticamente con un conjunto de datos ficticios del mes corriente para permitir pruebas inmediatas.
   - Implementa de forma asíncrona (`Promise`) todos los métodos de `RepositorioMovimientos`.

2. **`RepositorioSupabase` (Etapa 2 - Nube / Producción):**
   - Residirá en `lib/dal/repositorioSupabase.ts`.
   - Consume el cliente seguro de Supabase, validando la sesión activa y apoyándose en las políticas RLS.
   - Reemplaza a `RepositorioLocal` mediante inyección de dependencias o factory basada en variable de entorno (`NEXT_PUBLIC_APP_MODE=local | supabase`).

---

## 3. Modelo de Datos Detallado y Seguridad RLS (PostgreSQL)

### 3.1. Política Estricta de Privacidad
En estricto cumplimiento de `AGENTS.md`:
- **Datos permitidos del usuario:** Únicamente su correo electrónico (`email`), almacenado y gestionado de forma nativa en la tabla del sistema `auth.users` de Supabase (en Etapa 2).
- **Datos prohibidos en el esquema:** Queda terminantemente prohibido crear columnas, tablas o metadatos para: nombres propios, apellidos, cédula o documento de identidad, banco o entidad financiera, número de cuenta bancaria o tarjeta de crédito/débito, dirección de residencia, teléfono personal, empleador o datos laborales.

### 3.2. Definición del Esquema DDL (PostgreSQL para Etapa 2)

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE public.movimientos (
    id VARCHAR(100) PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    fecha DATE NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    categoria VARCHAR(30) NOT NULL,
    subcategoria VARCHAR(30) NULL,
    monto NUMERIC(12, 2) NOT NULL,
    descripcion VARCHAR(255) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),

    -- Restricciones de Dominio
    CONSTRAINT check_monto_positivo CHECK (monto > 0),
    CONSTRAINT check_tipo_valido CHECK (tipo IN ('INGRESO', 'GASTO')),
    CONSTRAINT check_categoria_valida CHECK (
        categoria IN ('INGRESO', 'ESENCIALES', 'AHORRO_INVERSION', 'DISFRUTE', 'IMPREVISTOS')
    ),
    CONSTRAINT check_subcategoria_valida CHECK (
        subcategoria IS NULL OR subcategoria IN (
            'COLCHON', 'METAS_INVERSION', 'SALUD', 'VIVIENDA', 'MERCADO', 'TRANSPORTE', 'SERVICIOS', 'DEUDAS'
        )
    ),
    CONSTRAINT check_consistencia_tipo_categoria CHECK (
        (tipo = 'INGRESO' AND categoria = 'INGRESO') OR
        (tipo = 'GASTO' AND categoria IN ('ESENCIALES', 'AHORRO_INVERSION', 'DISFRUTE', 'IMPREVISTOS'))
    ),
    CONSTRAINT check_consistencia_subcategoria_ahorro CHECK (
        (categoria = 'AHORRO_INVERSION' AND subcategoria IN ('COLCHON', 'METAS_INVERSION')) OR
        (categoria != 'AHORRO_INVERSION')
    )
);

CREATE INDEX idx_movimientos_usuario_fecha ON public.movimientos (user_id, fecha DESC);
CREATE INDEX idx_movimientos_usuario_periodo ON public.movimientos (user_id, tipo, fecha);
CREATE INDEX idx_movimientos_usuario_colchon ON public.movimientos (user_id, categoria, subcategoria, fecha);
```

### 3.3. Políticas de Seguridad Row Level Security (RLS)

```sql
ALTER TABLE public.movimientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimientos FORCE ROW LEVEL SECURITY;

CREATE POLICY "RLS_movimientos_select_propio" ON public.movimientos
FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "RLS_movimientos_insert_propio" ON public.movimientos
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "RLS_movimientos_update_propio" ON public.movimientos
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "RLS_movimientos_delete_propio" ON public.movimientos
FOR DELETE TO authenticated USING (auth.uid() = user_id);
```

---

## 4. Pipeline Asistido de Importación de Movimientos (6 Etapas)

El proceso de importación masiva se estructura como una canalización (*pipeline*) de 6 funciones modulares y secuenciales en `lib/importacion/pipeline.ts`. Cada etapa tiene un único propósito, es testeable unitariamente y garantiza la custodia humana antes de persistir los datos.

```mermaid
flowchart TD
    E1["1. recibirMovimientos(rawText, declarados)"]
    E2["2. reducirDatos(movimientosCrudos)"]
    E3["3. clasificarMovimientos(movimientosSanitizados)"]
    E4["4. verificarIntegridad(movimientosClasificados, declarados)"]
    E5["5. resumirMovimientos(movimientosClasificados)"]
    E6["6. aprobarYGuardar(movimientos, controles, repositorio)"]

    E1 -->|Lote preliminar estructurado| E2
    E2 -->|Descripciones enmascaradas con ***| E3
    E3 -->|Movimientos categorizados o PENDIENTE| E4
    E4 -->|Diagnóstico 4 Controles Verde/Rojo| E5
    E5 -->|Resumen agregado con trazabilidad de IDs| E6
    E6 -->|Persistencia aprobada por el usuario| PersistenciaFinal[(RepositorioMovimientos)]
```

### 4.1. Definición de Tipos del Pipeline

```typescript
export interface ControlDeclarado {
  cantidadMovimientos: number; // Conteo físico reportado por el extracto
  totalIngresos: number; // Monto acumulado de ingresos según extracto
  totalGastos: number; // Monto acumulado de gastos según extracto
}

export interface MovimientoCrudo {
  id: string;
  fecha: string;
  descripcion: string;
  monto: number;
}

export interface MovimientoSanitizado extends MovimientoCrudo {
  descripcionOriginal: string;
  contieneMascara: boolean;
}

export type EstadoFilaClasificacion = 'CLASIFICADO' | 'PENDIENTE';

export interface MovimientoClasificado extends MovimientoSanitizado {
  tipo: TipoMovimiento;
  categoria: CategoriaMovimiento | 'PENDIENTE';
  subcategoria: SubcategoriaMovimiento | null;
  palabraDetonante: string | null;
  estadoClasificacion: EstadoFilaClasificacion;
}

export interface EstadoControl {
  conforme: boolean; // true = Verde, false = Rojo
  declarado: number;
  calculado: number;
  diferencia: number;
  mensaje: string;
}

export interface ResultadoVerificacion {
  controlesConformes: boolean; // true si Controles A, B, C y D están en Verde
  controlA: EstadoControl; // Cantidad de registros
  controlB: EstadoControl; // Unicidad de identificadores
  controlC: EstadoControl; // Coincidencia de IDs únicos vs declarado
  controlD_Ingresos: EstadoControl; // Suma exacta de ingresos
  controlD_Gastos: EstadoControl; // Suma exacta de gastos
}

export interface ResumenCategoria {
  categoria: CategoriaMovimiento;
  subcategoria: SubcategoriaMovimiento | null;
  total: number;
  porcentaje: number;
  idsAsociados: string[];
}

export interface ResumenImportacion {
  totalIngresos: number;
  totalGastos: number;
  saldoNeto: number;
  categorias: ResumenCategoria[];
}
```

---

### 4.2. Especificación Técnica de las Seis Etapas

#### Etapa 1: `recibirMovimientos(rawText: string, declarados: ControlDeclarado)`
- **Propósito:** Parsea el texto sin procesar delimitado por `;` y normaliza cada línea a una estructura `MovimientoCrudo`.
- **Firma:**
  ```typescript
  export function recibirMovimientos(
    rawText: string,
    declarados: ControlDeclarado
  ): { movimientos: MovimientoCrudo[]; declarados: ControlDeclarado; erroresSintacticos: string[] };
  ```
- **Lógica y Reglas:**
  - Omite líneas vacías o compuestas exclusivamente por espacios en blanco.
  - Divide cada línea mediante el delimitador `;`. Debe contener exactamente 4 segmentos: `ID; fecha; descripción; valor`.
  - Normaliza la fecha a formato ISO `YYYY-MM-DD`.
  - Normaliza el valor numérico: remueve símbolos de moneda (`$`, `€`), separadores de miles y valida que sea numérico y $> 0$.
  - Si una línea no cumple la estructura de 4 campos, la agrega a `erroresSintacticos` sin abortar el procesamiento de las demás.

#### Etapa 2: `reducirDatos(movimientos: MovimientoCrudo[]): MovimientoSanitizado[]`
- **Propósito:** Aplica la sanitización obligatoria de privacidad sobre el campo `descripción`.
- **Firma:**
  ```typescript
  export function reducirDatos(movimientos: MovimientoCrudo[]): MovimientoSanitizado[];
  ```
- **Lógica y Reglas:**
  - Aplica la expresión regular de privacidad: busca cualquier secuencia continua de 6 o más dígitos numéricos (`\d{6,}`) y la sustituye estrictamente por `***`.
  - Marca la bandera `contieneMascara = true` si se efectuó algún reemplazo.
  - Preserva `descripcionOriginal` en memoria volátil de sesión para permitir reversión o edición antes de guardar, pero **nunca** la envía al repositorio persistente.

#### Etapa 3: `clasificarMovimientos(movimientos: MovimientoSanitizado[], reglas?: ReglaClasificacion[]): MovimientoClasificado[]`
- **Propósito:** Asigna tipo, categoría y subcategoría mediante reglas deterministas de palabras clave sin servicios externos de IA.
- **Firma:**
  ```typescript
  export function clasificarMovimientos(
    movimientos: MovimientoSanitizado[],
    reglasPersonalizadas?: ReglaClasificacion[]
  ): MovimientoClasificado[];
  ```
- **Lógica y Reglas:**
  - Evalúa la descripción sanitizada (en minúsculas y sin tildes) contra el diccionario de reglas oficiales fijas (definido en `REGLAS_NEGOCIO.md` v1.2):
    - `fondo de emergencia`, `colchon`, `reserva emergencia` $\rightarrow$ Tipo: `GASTO`, Cat: `AHORRO_INVERSION`, Subcat: `COLCHON`.
    - `farmacia`, `drogueria`, `medicamento`, `consulta medica`, `eps`, `prepagada`, `laboratorio`, `odontolog` $\rightarrow$ Tipo: `GASTO`, Cat: `ESENCIALES`, Subcat: `SALUD`.
    - `urgencia`, `grua`, `cerrajeria`, `plomeria urgente`, `reparacion urgente`, `choque` $\rightarrow$ Tipo: `GASTO`, Cat: `IMPREVISTOS`.
    - `nomina`, `salario`, `sueldo`, `honorarios`, `pago quincena`, `pension`, `comision venta` $\rightarrow$ Tipo: `INGRESO`, Cat: `INGRESO`.
    - `arriendo`, `alquiler`, `hipoteca`, `administracion edificio`, `canon` $\rightarrow$ Tipo: `GASTO`, Cat: `ESENCIALES`, Subcat: `VIVIENDA`.
    - `supermercado`, `mercado`, `carniceria`, `panaderia`, `fruver`, `viveres`, `exito`, `jumbo`, `carulla`, `d1`, `ara`, `olimpica` $\rightarrow$ Tipo: `GASTO`, Cat: `ESENCIALES`, Subcat: `MERCADO`.
    - `gasolina`, `combustible`, `metro`, `transmilenio`, `bus`, `peaje`, `taxi`, `uber`, `didi`, `pasajes` $\rightarrow$ Tipo: `GASTO`, Cat: `ESENCIALES`, Subcat: `TRANSPORTE`.
    - `acueducto`, `energia`, `agua`, `luz`, `gas natural`, `internet`, `telefonia`, `claro`, `tigo`, `movistar`, `epm`, `enel` $\rightarrow$ Tipo: `GASTO`, Cat: `ESENCIALES`, Subcat: `SERVICIOS`.
    - `cuota credito`, `tarjeta credito`, `banco cuota`, `prestamo`, `libranza` $\rightarrow$ Tipo: `GASTO`, Cat: `ESENCIALES`, Subcat: `DEUDAS`.
    - `fiducia`, `fondo inversion`, `cdt`, `ahorro vivienda`, `acciones`, `aportes voluntarias` $\rightarrow$ Tipo: `GASTO`, Cat: `AHORRO_INVERSION`, Subcat: `METAS_INVERSION`.
    - `restaurante`, `cafe`, `cafeteria`, `bar`, `cerveza`, `domicilios`, `cine`, `concierto`, `spotify`, `netflix`, `hbo`, `prime`, `ropa`, `salida` $\rightarrow$ Tipo: `GASTO`, Cat: `DISFRUTE`.
  - **Tratamiento de Ambigüedad o Ausencia:**
    - Si no coincide ningún patrón, o si coinciden patrones de categorías distintas (conflicto), se marca:
      `categoria = 'PENDIENTE'`, `subcategoria = null`, `palabraDetonante = null`, `estadoClasificacion = 'PENDIENTE'`.
    - **Prohibición absoluta:** Nunca asignar categorías al azar o por inferencias probabilísticas.

#### Etapa 4: `verificarIntegridad(movimientos: MovimientoClasificado[], declarados: ControlDeclarado): ResultadoVerificacion`
- **Propósito:** Evalúa los cuatro controles matemáticos de integridad estricta frente al extracto.
- **Firma:**
  ```typescript
  export function verificarIntegridad(
    movimientos: MovimientoClasificado[],
    declarados: ControlDeclarado
  ): ResultadoVerificacion;
  ```
- **Lógica de los 4 Controles:**
  1. **Control A (Cantidad de Registros):**
     $\text{calculado} = \text{movimientos.length}$.
     $\text{conforme} = (\text{calculado} === \text{declarados.cantidadMovimientos})$.
  2. **Control B (Unicidad de Identificadores):**
     Verifica que cada ID aparezca exactamente una vez. Si hay duplicados, `conforme = false` y en el mensaje se listan los IDs repetidos.
  3. **Control C (Conteo de IDs Únicos):**
     $\text{calculado} = \text{new Set(movimientos.map(m => m.id)).size}$.
     $\text{conforme} = (\text{calculado} === \text{declarados.cantidadMovimientos})$.
  4. **Control D (Balance de Sumas de Control):**
     - Subcontrol Ingresos: $\sum \text{monto}(\text{tipo} = \text{'INGRESO'}) === \text{declarados.totalIngresos}$.
     - Subcontrol Gastos: $\sum \text{monto}(\text{tipo} = \text{'GASTO'}) === \text{declarados.totalGastos}$.
     - Permite tolerancia matemática estricta de centavos: $|\text{diferencia}| < 0.01$.
     - Si hay descuadre, calcula la diferencia monetaria exacta ($d = \text{calculado} - \text{declarado}$) y la adjunta al mensaje de error descriptivo.
  - `controlesConformes`: Es `true` si y solo si los cuatro controles (A, B, C, D-Ingresos y D-Gastos) están conformes (Verde).

#### Etapa 5: `resumirMovimientos(movimientos: MovimientoClasificado[]): ResumenImportacion`
- **Propósito:** Genera el desglose transparente de importes por categoría y subcategoría, vinculando cada cifra a la lista auditable de IDs.
- **Firma:**
  ```typescript
  export function resumirMovimientos(movimientos: MovimientoClasificado[]): ResumenImportacion;
  ```
- **Lógica:**
  - Agrupa montos por `(categoria, subcategoria)`.
  - Almacena para cada grupo el arreglo `idsAsociados: string[]` con los IDs de los movimientos que componen la suma.
  - No emite juicios morales ni conclusiones especulativas.

#### Etapa 6: `aprobarYGuardar(movimientos: MovimientoClasificado[], verificacion: ResultadoVerificacion, repositorio: RepositorioMovimientos): Promise<EntidadMovimiento[]>`
- **Propósito:** Guardrail infranqueable que valida la autorización humana y persiste el lote exclusivamente si se cumplen todas las condiciones de integridad.
- **Firma:**
  ```typescript
  export async function aprobarYGuardar(
    movimientos: MovimientoClasificado[],
    verificacion: ResultadoVerificacion,
    repositorio: RepositorioMovimientos
  ): Promise<EntidadMovimiento[]>;
  ```
- **Guardrails de Bloqueo:**
  - Lanza error de validación inmediato si:
    1. `verificacion.controlesConformes === false` (al menos un control en Rojo).
    2. Existe al menos un movimiento con `categoria === 'PENDIENTE'` o `estadoClasificacion === 'PENDIENTE'`.
    3. Hay movimientos con montos $\le 0$ o fechas inválidas.
  - **Prohibición de cuadres forzados:** Prohibido crear transacciones artificiales de ajuste, redondeos no autorizados o alterar cifras del extracto.
  - Al superar todos los guardrails, formatea los movimientos a `NuevoMovimientoDTO[]` persistiendo la descripción sanitizada y llama a `repositorio.guardarLote(loteDTO)`.

---

## 5. Rutas de API y Contratos de Interfaz

### 5.1. `POST /api/movimientos/importar`
Endpoint que procesa o valida el lote de movimientos para persistirlo en el repositorio activo.

- **Request Body:**
```json
{
  "declarados": {
    "cantidadMovimientos": 3,
    "totalIngresos": 3500000.00,
    "totalGastos": 1500000.00
  },
  "movimientos": [
    {
      "id": "MOV-01",
      "fecha": "2026-11-05",
      "tipo": "INGRESO",
      "categoria": "INGRESO",
      "subcategoria": null,
      "monto": 3500000.00,
      "descripcion": "Pago quincena nómina"
    },
    {
      "id": "MOV-02",
      "fecha": "2026-11-08",
      "tipo": "GASTO",
      "categoria": "ESENCIALES",
      "subcategoria": "VIVIENDA",
      "monto": 1200000.00,
      "descripcion": "Arriendo mensual"
    },
    {
      "id": "MOV-03",
      "fecha": "2026-11-10",
      "tipo": "GASTO",
      "categoria": "AHORRO_INVERSION",
      "subcategoria": "COLCHON",
      "monto": 300000.00,
      "descripcion": "Aporte a fondo de emergencia"
    }
  ]
}
```
- **Códigos de Estado:**
  - `201 Created`: Lote verificado y persistido exitosamente en el repositorio.
  - `400 Bad Request`: Discrepancia en controles, filas pendientes de clasificación o datos inválidos.
  - `401 Unauthorized`: No autorizado (en Etapa 2).

---

### 5.2. `GET /api/diagnostico`
Calcula el balance financiero mensual consumiendo el repositorio activo e invocando `calcularDiagnostico`.

- **Query Parameters:** `mes` (1-12), `anio` (YYYY).
- **Respuesta JSON (200 OK):**
```json
{
  "periodo": { "mes": 11, "anio": 2026 },
  "diagnostico": {
    "totales": {
      "ingresos": 3500000.00,
      "gastos": 1500000.00,
      "esenciales": 1200000.00,
      "disfrute": 0.00,
      "ahorroInversion": 300000.00,
      "ahorroColchonMes": 300000.00,
      "ahorroMetasMes": 0.00,
      "imprevistos": 0.00,
      "saldoLibre": 2000000.00
    },
    "porcentajes": {
      "esenciales": 34.29,
      "disfrute": 0.00,
      "ahorroInversion": 8.57,
      "imprevistos": 0.00
    },
    "banderas": {
      "alertaDeficit": false,
      "desbalanceEsenciales": false,
      "desbalanceDisfrute": false,
      "desbalanceAhorro": true,
      "tieneImprevistos": false
    },
    "estado": "DESBALANCE_GASTOS",
    "comunicacion": {
      "titulo": "Espacio para impulsar tu ahorro",
      "mensajePrincipal": "Has destinado el 8.57% de tus ingresos a ahorro e inversión este mes (la meta sugerida es del 20 %). Todo monto ahorrado, por pequeño que parezca, construye tu colchón de tranquilidad.",
      "observaciones": []
    },
    "colchon": {
      "montoAcumulado": 900000.00,
      "mesesCobertura": 0.75,
      "escala": "CONSTRUCCION_INICIAL",
      "comunicacion": {
        "titulo": "Paso a paso: construyendo tu primer mes de respaldo",
        "mensaje": "Tu colchón acumulado cubre aproximadamente 0.8 meses de tus gastos esenciales. ¡Ya diste el paso más difícil, que es comenzar!"
      }
    },
    "avisoLegal": "Orientación general, no asesoría financiera. Las decisiones son tuyas."
  }
}
```

---

## 6. Especificación Técnica de la Función `calcularDiagnostico`

Ubicada en `lib/diagnostico.ts`, es la única responsable de calcular la salud financiera según la regla 50/30/20 y la métrica de cobertura del colchón.

### 6.1. Tipos e Interfaces de TypeScript

```typescript
export type EstadoDiagnostico =
  | 'PENDIENTE'
  | 'ALERTA_DEFICIT'
  | 'DESBALANCE_GASTOS'
  | 'SALUDABLE_EQUILIBRADO';

export type EscalaColchon =
  | 'SIN_ESENCIALES'
  | 'EN_CEROS'
  | 'CONSTRUCCION_INICIAL'
  | 'PROTECCION_BASICA'
  | 'ALTA_SOLIDEZ';

export interface ParametrosDiagnostico {
  movimientos: EntidadMovimiento[];
  colchonAcumuladoHistorico?: number;
}

export interface MetricaColchon {
  montoAcumulado: number;
  mesesCobertura: number | null;
  escala: EscalaColchon;
  comunicacion: {
    titulo: string;
    mensaje: string;
  };
}

export interface ResultadoDiagnostico {
  estado: EstadoDiagnostico;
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

export const AVISO_LEGAL_OBLIGATORIO =
  'Orientación general, no asesoría financiera. Las decisiones son tuyas.';
```

### 6.2. Firma y Reglas de Negocio
```typescript
export function calcularDiagnostico(params: ParametrosDiagnostico): ResultadoDiagnostico;
```

#### Reglas Lógicas:
1. **Total Ingresos en Cero:** Si $\text{Total Ingresos} = 0$, retorna inmediatamente estado `PENDIENTE` con porcentajes `null` (evitando división por cero).
2. **Saldo Libre:** $\text{Saldo Libre} = \text{Ingresos} - (\text{Esenciales} + \text{Disfrute} + \text{Ahorro Total} + \text{Imprevistos})$.
3. **Prioridad de Estados:**
   - Si $\text{Saldo Libre} < 0 \rightarrow$ `ALERTA_DEFICIT`.
   - Si $\text{Saldo Libre} \ge 0$ pero ($\text{Esenciales} > 50\%$ o $\text{Disfrute} > 30\%$ o $\text{Ahorro} < 20\%$) $\rightarrow$ `DESBALANCE_GASTOS`.
   - Si $\text{Saldo Libre} \ge 0$ y $\text{Esenciales} \le 50\%$ y $\text{Disfrute} \le 30\%$ y $\text{Ahorro} \ge 20\% \rightarrow$ `SALUDABLE_EQUILIBRADO`.
4. **Métrica del Colchón:**
   - Si $\text{Esenciales} = 0 \rightarrow$ `mesesCobertura = null`, escala `SIN_ESENCIALES`.
   - Si $\text{Esenciales} > 0$: $\text{Meses} = \frac{\text{Colchón Acumulado}}{\text{Esenciales}}$.
     - $\text{Colchón} = 0 \rightarrow$ Escala `EN_CEROS` ($0 \text{ meses}$), con tono empático y sin colores de alarma punitiva.
     - $\text{Meses} < 1 \rightarrow$ Escala `CONSTRUCCION_INICIAL`.
     - $1 \le \text{Meses} < 3 \rightarrow$ Escala `PROTECCION_BASICA`.
     - $\text{Meses} \ge 3 \rightarrow$ Escala `ALTA_SOLIDEZ`.
5. **Aviso Legal:** Retorna permanentemente el texto literal: *«Orientación general, no asesoría financiera. Las decisiones son tuyas.»*.

---

## 7. Especificación de Pantallas de Frontend

### 7.1. Pantalla «Importar» (`/importar`)
- **Propósito:** Entrada masiva y sin fricciones de los movimientos del extracto del mes.
- **Componentes y Elementos:**
  - Encabezado con título claro: *«Importar movimientos del mes»* e instrucciones del formato esperado (`ID; fecha; descripción; valor`).
  - **Área de Texto Multilínea (Textarea):**
    - Placeholder con ejemplo legible de líneas de extracto.
    - Botón de utilidad *«Cargar datos de ejemplo»* (ficticios) para pruebas instantáneas en la Etapa 1.
  - **Panel de Parámetros de Control Declarados:**
    - Input numérico: *«Cantidad total de movimientos del extracto»*.
    - Input numérico/moneda: *«Total de ingresos declarado ($)»*.
    - Input numérico/moneda: *«Total de gastos declarado ($)»*.
  - **Botón de Acción Principal:**
    - *«Continuar a revisión y aprobación»*, con validación en cliente de campos completos. Al hacer clic, procesa las Etapas 1, 2, 3, 4 y 5 y redirige a la pantalla de revisión.
  - **Aviso Legal y de Privacidad Permanente:** Visible al pie.

---

### 7.2. Pantalla «Revisar y aprobar» (`/importar/revision`)
- **Propósito:** Supervisión humana total, resolución de inconsistencias, edición directa y aprobación voluntaria.
- **Componentes y Elementos:**
  - **Banner de Privacidad de Datos Sanitizados:**
    - Mensaje destacado: *«Hemos protegido automáticamente los números extensos detectados (***). Recuerda revisar que las descripciones no incluyan nombres propios ni datos que no desees conservar.»*.
  - **Panel de Semáforos de Integridad (Los 4 Controles):**
    - Tarjeta Control A: Cantidad de Registros (Insignia Verde / Roja con delta numérico).
    - Tarjeta Control B: Unicidad de Identificadores (Insignia Verde / Roja con IDs duplicados si existen).
    - Tarjeta Control C: Conteo de IDs Únicos frente a declarado (Insignia Verde / Roja).
    - Tarjeta Control D: Sumas de Control (Verde si coincide exactamente; Rojo con desglose de la diferencia monetaria exacta para Ingresos y Gastos).
  - **Tabla Interactiva de Movimientos:**
    - Columnas: `ID`, `Fecha`, `Descripción` (campo de texto editable directamente), `Valor` (editable), `Tipo`, `Categoría` (selector desplegable), `Subcategoría` (selector condicional si es Ahorro) y `Palabra Detonante / Estado`.
    - Resaltado visual en amarillo/naranja suave para filas con estado `PENDIENTE`.
    - Opción de eliminar una fila o añadir un movimiento faltante.
    - Cualquier edición recalcula en tiempo real los 4 semáforos y el resumen.
  - **Panel de Resumen Agrupado:**
    - Listado de categorías y montos acumulados.
    - Cada categoría muestra la lista cliqueable de IDs asociados (`idsAsociados`) que al seleccionarse resaltan las filas en la tabla.
  - **Botón Principal de Custodia:**
    - Botón: *«Aprobar y guardar movimientos»*.
    - **Bloqueo estricto:** Permanece deshabilitado mientras cualquier semáforo esté en Rojo o queden filas con estado `PENDIENTE`. Muestra tooltip explicativo accesible.

---

### 7.3. Pantalla «Mi mes» / Tablero (`/mi-mes` o `/dashboard`)
- **Propósito:** Visualización de los movimientos consolidados y diagnóstico integral de salud financiera del mes.
- **Componentes y Elementos:**
  - **Selector de Período:** Desplegable de mes y año con botón para sincronizar al mes actual.
  - **Tarjetas de Resumen (KPIs):**
    - *Total Ingresos* (verde).
    - *Total Gastos* (gris neutro).
    - *Saldo Libre Disponible* (verde si $\ge 0$, rojo si $< 0$).
  - **Tarjeta Principal de Diagnóstico 50/30/20:**
    - Indicador de estado (`PENDIENTE`, `ALERTA DE DÉFICIT`, `DESBALANCE DE GASTOS`, `SALUDABLE / EQUILIBRADO`).
    - Barras comparativas de distribución real vs. meta (Esenciales 50 %, Disfrute 30 %, Ahorro 20 %).
    - Bloque de orientación empática y constructiva.
  - **Tarjeta de Resiliencia: "Meses de Cobertura del Colchón":**
    - Valor numérico destacado de meses (ej. `1.2 meses` o `0 meses - Tu punto de partida`).
    - Medidor visual accesible de escala referencial.
    - Tratamiento sin alarma roja punitiva para el valor $0$.
    - Textos motivadores de acompañamiento.
  - **Historial de Movimientos Guardados:**
    - Tabla accesible con opciones de búsqueda, filtro por categoría y botón de eliminación individual con diálogo modal de confirmación.
  - **Aviso Legal Obligatorio:** Visible al pie con la leyenda inmutable.

---

## 8. Plan de Trabajo Técnico por Roles

```mermaid
graph LR
    subgraph T_BE ["Rol: backend"]
        B1["DAL: Interfaz e implementación RepositorioLocal"]
        B2["Pipeline de Importación (Etapas 1 a 6)"]
        B3["calcularDiagnostico con cobertura colchón"]
        B4["Route Handlers (/api/movimientos/importar, /api/diagnostico)"]
    end

    subgraph T_FE ["Rol: frontend"]
        F1["Pantalla «Importar» con carga de ejemplos"]
        F2["Pantalla «Revisar y aprobar» con semáforos y edición"]
        F3["Pantalla «Mi mes» con KPIs, diagnóstico y colchón"]
        F4["Componentes de accesibilidad WCAG y leyendas legales"]
    end

    subgraph T_QA ["Rol: pruebas"]
        Q1["Pruebas Unitarias del Pipeline de Importación"]
        Q2["Pruebas Unitarias de calcularDiagnostico"]
        Q3["Pruebas de DAL Local y Guardrails de Integridad"]
    end

    subgraph T_DB ["Rol: base-datos (Etapa 2)"]
        D1["Migraciones DDL PostgreSQL"]
        D2["Políticas RLS en Supabase"]
        D3["RepositorioSupabase"]
    end

    B1 --> B2 --> B3 --> B4
    B2 -.-> F1
    B2 -.-> F2
    B3 -.-> F3
    B2 --> Q1
    B3 --> Q2
    B1 --> Q3
    D1 --> D2 --> D3
```

### 8.1. Rol: `backend`
- **Tareas asignadas:**
  1. `BE-01`: Definir contratos de dominio e interfaz `RepositorioMovimientos` en `lib/dal/tipos.ts`.
  2. `BE-02`: Implementar `RepositorioLocal` en `lib/dal/repositorioLocal.ts` con soporte asíncrono y precarga de datos ficticios del mes corriente.
  3. `BE-03`: Implementar las 6 etapas del pipeline de importación en `lib/importacion/pipeline.ts`:
     - `recibirMovimientos` (parseo y normalización).
     - `reducirDatos` (máscara `***` para números $\ge 6$ dígitos).
     - `clasificarMovimientos` (diccionario de palabras clave y manejo de `PENDIENTE`).
     - `verificarIntegridad` (Controles A, B, C y D con deltas exactos).
     - `resumirMovimientos` (agrupación y trazabilidad de IDs).
     - `aprobarYGuardar` (guardrails de bloqueo estricto).
  4. `BE-04`: Implementar `calcularDiagnostico` en `lib/diagnostico.ts` con la regla 50/30/20, cálculo seguro de meses de cobertura del colchón y aviso legal obligatorio.
  5. `BE-05`: Implementar los Route Handlers en `app/api/movimientos/route.ts`, `app/api/movimientos/importar/route.ts` y `app/api/diagnostico/route.ts`.

### 8.2. Rol: `frontend`
- **Tareas asignadas:**
  1. `FE-01`: Desarrollar la pantalla «Importar» (`app/importar/page.tsx`) con área de texto multilínea, campos de control del extracto y botón para precargar lote de datos ficticios.
  2. `FE-02`: Construir la pantalla «Revisar y aprobar» (`app/importar/revision/page.tsx`):
     - Componente de semáforos visuales (Verde/Rojo con deltas numéricos) para Controles A, B, C y D.
     - Tabla editable de movimientos con selección de categoría y subcategoría.
     - Resumen agregado interactivo con resaltado de filas al seleccionar IDs.
     - Botón de confirmación con bloqueo reactivo estricto.
  3. `FE-03`: Diseñar la pantalla «Mi mes» (`app/mi-mes/page.tsx` o `app/page.tsx`):
     - Selector de período mensual.
     - Tarjetas de KPIs de ingresos, gastos y saldo libre.
     - Tarjeta principal de Diagnóstico 50/30/20.
     - Widget de Resiliencia del Colchón con escala orientativa y tratamiento constructivo de $0 \text{ meses}$.
  4. `FE-04`: Incorporar de forma inmutable el aviso legal obligatorio: *«Orientación general, no asesoría financiera. Las decisiones son tuyas.»* en todas las pantallas.
  5. `FE-05`: Asegurar navegación completa por teclado, contraste accesible (WCAG AA) y retroalimentación mediante `aria-live`.

### 8.3. Rol: `pruebas`
- **Tareas asignadas:**
  1. `QA-01`: Pruebas unitarias de las 6 etapas del pipeline de importación (`__tests__/importacion.test.ts`):
     - Sanitización de números $\ge 6$ dígitos en descripciones y preservación de texto ordinario.
     - Reglas deterministas de palabras clave y asignación obligatoria de `PENDIENTE` ante términos desconocidos o ambiguos.
     - Evaluación de los 4 controles de integridad con casos conformes y casos con discrepancias (faltante de centavos, IDs duplicados, cantidad discordante).
     - Validación del guardrail de bloqueo en `aprobarYGuardar` impidiendo guardar ante cualquier fallo.
  2. `QA-02`: Pruebas unitarias de `calcularDiagnostico` (`__tests__/diagnostico.test.ts`):
     - Total de ingresos en cero (`PENDIENTE`, sin división por cero).
     - Déficit, desbalances y distribución saludable.
     - Cobertura del Colchón: gastos esenciales en cero (`SIN_ESENCIALES`), colchón en cero (`EN_CEROS` motivador sin alertas rojas), $<1$ mes, $1$ a $3$ meses y $>3$ meses.
     - Validación de presencia textual exacta del aviso legal obligatorio.
  3. `QA-03`: Pruebas de la capa de acceso a datos (`__tests__/dalLocal.test.ts`):
     - Persistencia y consulta en `RepositorioLocal`.
     - Consulta del histórico acumulado del colchón.

### 8.4. Rol: `base-datos` (Preparación para Etapa 2)
- **Tareas asignadas:**
  1. `BD-01`: Script de migración PostgreSQL `supabase/migrations/0001_crear_tabla_movimientos.sql` con DDL completo, tipos, restricciones y claves foráneas.
  2. `BD-02`: Definición y auditoría de políticas RLS para aislamiento estricto por `auth.uid() = user_id`.
  3. `BD-03`: Implementación de `RepositorioSupabase` adaptando la interfaz `RepositorioMovimientos` para la transición a producción en la nube.


---

## Compartir mi mes (agregado el 1 de diciembre de 2026)

- **Pantalla:** `/compartir` (`app/compartir/page.tsx`), con enlace en el menú principal.
- **Lógica:** `lib/compartir/index.ts`, funciones sin efectos secundarios:
  - `construirFicha(totales, mes, anio)`: arma los cinco datos a partir de `/api/diagnostico`.
  - `generarTextoTarjeta`, `generarTextoAlternativo`, `generarGuion`: un texto por formato. Cifras con punto de miles.
  - `verificarConsistencia(ficha, textos)`: devuelve, por cada dato y formato, si coincide, y las cifras que no están en la ficha.
- **Datos:** reutiliza `GET /api/diagnostico?mes=&anio=`. No hay rutas nuevas ni se guarda nada.
- **Audio:** síntesis de voz del navegador (`speechSynthesis`), con medición de la duración real. Sin servicios externos ni llaves.
- **Pruebas:** `node tests/casos-compartir.mjs` (correcto, cifra cambiada, dato ausente, dato inventado, mes cambiado).
- **Modo local:** se mantiene la Etapa 1 de AGENTS.md.
