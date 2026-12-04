# Reglas del Proyecto: Finanzas Claras

Documento de directrices y reglas operativas para agentes, subagentes y colaboradores del proyecto.

---

## 1. Descripción del Proyecto

- **Nombre:** Finanzas Claras
- **Propósito:** Aplicación web de control de finanzas personales.
- **Funcionalidad principal:** Permite a cada usuario registrar sus ingresos y gastos del mes y visualizar un diagnóstico financiero claro y oportuno.
- **Idioma del proyecto:** Todo el contenido, código, documentación, comentarios y comunicación debe ser en **español**.

---

## 2. Arquitectura en Tres Capas

1. **Capa de Datos:**
   - Base de datos relacional PostgreSQL alojada en **Supabase**.
2. **Capa de Backend:**
   - Rutas de API desarrolladas con **Next.js** (API Routes / Route Handlers).
3. **Capa de Frontend:**
   - Interfaz de usuario y páginas desarrolladas en **Next.js**.

- **Control de versiones:** Repositorio en **GitHub**.
- **Despliegue e infraestructura:** **Vercel**.

---

## 3. Privacidad y Manejo de Datos

- **Datos de usuario permitidos:**
  - Únicamente se almacena el **correo electrónico** para efectos de autenticación e inicio de sesión.
- **Datos de transacciones/movimientos permitidos:**
  - Fecha.
  - Tipo (ingreso / gasto).
  - Categoría.
  - Valor (monto).
  - Descripción (opcional).
- **Datos estrictamente PROHIBIDOS (nunca solicitar ni almacenar):**
  - Nombre completo.
  - Número de identificación / Cédula.
  - Entidad bancaria o banco.
  - Número de cuenta o tarjeta.
  - Dirección física.
  - Empleador o datos laborales.
- **Aislamiento y control:**
  - Cada usuario tiene acceso exclusivo a sus propios movimientos.
  - El usuario puede consultar y borrar sus movimientos en cualquier momento.

---

## 4. Seguridad

- **Autenticación:**
  - Implementada exclusivamente mediante **Supabase Auth**.
- **Gestión de credenciales y secretos:**
  - Todas las llaves, secretos y credenciales deben residir en **variables de entorno**.
  - Queda estrictamente prohibido incluir llaves o secretos en el código fuente o subirlos al repositorio.
  - Debe mantenerse un archivo `.env.example` documentado con claves de ejemplo (sin valores reales).
  - El archivo `.gitignore` debe excluir explícitamente `.env.local` y cualquier archivo de entorno real.
- **Protección de llaves privilegiadas:**
  - La llave de servicio (*Service Role Key*) de Supabase **nunca** debe exponerse ni enviarse al navegador/cliente.
- **Validación en backend:**
  - El backend debe validar exhaustivamente todos los datos recibidos antes de procesarlos o persistirlos.

---

## 5. Metodología y Forma de Trabajo con Agentes

- **Delimitación de roles:**
  - Cada agente o subagente debe modificar únicamente los archivos que correspondan a su rol específico asignado.
- **Persistencia de acuerdos:**
  - Todo acuerdo, definición de diseño o decisión técnica debe quedar registrado explícitamente en archivos del proyecto (los subagentes no tienen visibilidad del historial de conversación general).
- **Ejecución de comandos:**
  - Se debe solicitar autorización explícita antes de ejecutar cualquier comando en la terminal.
- **Datos de prueba:**
  - Se deben utilizar exclusivamente datos ficticios/inventados durante el desarrollo y las pruebas.

---

## 6. Etapa 1: Modo Local de Demostración

- **Alcance y entorno:** En esta primera etapa, la aplicación corre exclusivamente de manera local en este computador, sin conexión a Supabase y sin requerir inicio de sesión.
- **Datos de prueba:** Opera enteramente con datos ficticios e inventados para demostrar los flujos de punta a punta.
- **Capa de acceso a datos desacoplada:** Todo almacenamiento, consulta y persistencia de movimientos y configuraciones se realiza a través de una única **capa de acceso a datos** (interfaz de repositorio / abstracción de datos). Esto garantiza que, en la etapa siguiente, se pueda reemplazar esta implementación local por el cliente real de Supabase sin tocar ni modificar el resto del sistema (backend, lógica de negocio o frontend).
