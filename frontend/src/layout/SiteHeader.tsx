import { ComingSoon } from "./ComingSoon";
import styles from "./SiteHeader.module.css";

interface SiteHeaderProps {
  overPhoto: boolean;
}

export function SiteHeader({ overPhoto }: SiteHeaderProps) {
  const inCatalog = window.location.pathname === "/catalogo";

  return (
    <header className={overPhoto ? styles.overPhoto : styles.header}>
      <div className={styles.content}>
        <a className={styles.home} href="/">
          <span className={styles.logo} />
          <span className={styles.hidden}>Aventura 360, ir al inicio</span>
        </a>
        <nav className={styles.links} aria-label="Principal">
          <a
            className={styles.link}
            href="/catalogo"
            aria-current={inCatalog ? "page" : undefined}
          >
            Catálogo
          </a>
          {/* TODO HU-09: cambiar por un enlace a las ofertas */}
          <ComingSoon name="Ofertas">
            <span className={styles.link}>Ofertas</span>
          </ComingSoon>
        </nav>
        <div className={styles.actions}>
          {/* TODO HU-05: abrir la búsqueda */}
          <ComingSoon name="Buscar">
            <span className={styles.search} />
          </ComingSoon>
          <a className={styles.account} href="/login">
            <span className={styles.user} />
            <span className={styles.hidden}>Iniciar sesión</span>
          </a>
          {/* TODO HU-10: abrir el carrito y mostrar cuántos productos tiene */}
          <ComingSoon name="Carrito">
            <span className={styles.cart} />
          </ComingSoon>
        </div>
      </div>
    </header>
  );
}
