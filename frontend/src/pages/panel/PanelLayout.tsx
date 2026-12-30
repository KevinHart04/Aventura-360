import type { ReactNode } from "react";

import boxIcon from "../../assets/icon-box.svg";
import styles from "./PanelLayout.module.css";

interface PanelLayoutProps {
  children: ReactNode;
}

export function PanelLayout({ children }: PanelLayoutProps) {
  return (
    <div className={styles.layout}>
      <div className={styles.side}>
        <a
          className={styles.home}
          href="/"
          aria-label="Aventura 360, ir al inicio"
        >
          <span className={styles.logo} />
        </a>
        <nav className={styles.nav} aria-label="Panel">
          <a
            className={styles.link}
            href="/panel/productos"
            aria-current="page"
          >
            <img src={boxIcon} alt="" width={20} height={20} />
            Productos y Stock
          </a>
        </nav>
      </div>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
