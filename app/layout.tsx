import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Finanzas Claras | Control personal de ingresos y gastos',
  description:
    'Aplicación web accesible y privada de finanzas personales con diagnóstico claro y oportuno.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        {/* Enlace de salto para accesibilidad por teclado y lectores de pantalla */}
        <a href="#contenido-principal" className="skip-link">
          Saltar al contenido principal
        </a>

        {/* Encabezado accesible con navegación */}
        <header className="layout-header" role="banner">
          <div className="layout-nav-container">
            <Link href="/" className="logo-area" aria-label="Finanzas Claras - Inicio">
              <div className="logo-icono" aria-hidden="true">
                FC
              </div>
              <div>
                <span className="logo-titulo">Finanzas Claras</span>
                <span className="badge-modo-local" style={{ marginLeft: '0.5rem' }}>
                  Modo Local Demostración
                </span>
              </div>
            </Link>

            <nav aria-label="Navegación principal" role="navigation">
              <ul className="nav-links">
                <li>
                  <Link href="/" className="nav-enlace">
                    Mi mes
                  </Link>
                </li>
                <li>
                  <Link href="/importar" className="nav-enlace">
                    Importar movimientos
                  </Link>
                </li>
                <li>
                  <Link href="/compartir" className="nav-enlace">
                    Compartir mi mes
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </header>

        {/* Contenedor principal de la aplicación */}
        <main id="contenido-principal" className="contenido-pagina" role="main">
          {children}
        </main>

        {/* Pie de página con leyenda legal obligatoria y principios éticos */}
        <footer className="layout-footer" role="contentinfo">
          <div className="footer-contenedor">
            {/* Aviso legal obligatorio permanente */}
            <div className="aviso-legal-destacado" role="note" aria-label="Aviso legal obligatorio">
              <span aria-hidden="true" style={{ fontSize: '1.25rem' }}>
                ⚖️
              </span>
              <div>
                <strong>Aviso importante:</strong> Orientación general, no asesoría financiera. Las
                decisiones son tuyas.
              </div>
            </div>

            <div className="footer-secundario">
              <p>
                <strong>Finanzas Claras</strong> &copy; {new Date().getFullYear()} — Control ético,
                accesible y privado de finanzas personales.
              </p>
              <p>Tus datos se procesan localmente sin intermediarios externos ni almacenamiento de datos sensibles.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
