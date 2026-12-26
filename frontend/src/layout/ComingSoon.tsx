import type { ReactNode } from "react";

import styles from "./ComingSoon.module.css";

interface ComingSoonProps {
  name: string;
  children: ReactNode;
}

// * Función que está en el diseño pero es de otra historia: se ve como en el
// * diseño y avisa "Próximamente" al pasar el mouse o llegar con el teclado
export function ComingSoon({ name, children }: ComingSoonProps) {
  return (
    <button
      className={styles.button}
      type="button"
      aria-disabled="true"
      aria-label={`${name} (próximamente)`}
    >
      <span className={styles.content}>{children}</span>
      <span className={styles.notice}>Próximamente</span>
    </button>
  );
}
