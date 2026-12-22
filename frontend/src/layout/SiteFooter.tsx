import styles from "./SiteFooter.module.css";

// ? El diseño también trae Colecciones, Novedades, Ofertas Flash y Contacto:
// ? se suman cuando existan esas páginas
const GROUPS = [
  {
    title: "Tienda",
    links: [
      { text: "Inicio", href: "/" },
      { text: "Catálogo", href: "/catalogo" },
    ],
  },
  {
    title: "Tu cuenta",
    links: [
      { text: "Iniciar sesión", href: "/login" },
      { text: "Crear cuenta", href: "/registro" },
    ],
  },
];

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
          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className={styles.title}>{group.title}</p>
              <ul className={styles.links}>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a className={styles.link} href={link.href}>
                      {link.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className={styles.legal}>
          © 2026 Aventura 360. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
