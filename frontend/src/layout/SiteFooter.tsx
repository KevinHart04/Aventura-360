import { ComingSoon } from "./ComingSoon";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.content}>
        <div className={styles.columns}>
          <div>
            <p className={styles.brand}>AVENTURA 360</p>
            <p className={styles.text}>
              Equipamiento técnico diseñado para resistir, inspirar y
              acompañarte en cada expedición al aire libre.
            </p>
          </div>
          {/* TODO: cambiar por enlaces cuando existan esas páginas */}
          <nav aria-label="Tienda">
            <p className={styles.title}>Tienda</p>
            <ul className={styles.links}>
              <li>
                <ComingSoon name="Colecciones">Colecciones</ComingSoon>
              </li>
              <li>
                <ComingSoon name="Novedades">Novedades</ComingSoon>
              </li>
              <li>
                <a className={styles.link} href="/#ofertas">
                  Ofertas Flash
                </a>
              </li>
            </ul>
          </nav>
          <nav aria-label="Soporte">
            <p className={styles.title}>Soporte</p>
            <ul className={styles.support}>
              <li>
                <ComingSoon name="Contacto">Contacto</ComingSoon>
              </li>
            </ul>
          </nav>
        </div>
        <p className={styles.legal}>
          © 2026 Aventura 360. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
