import styles from "./PanelNotice.module.css";

export interface Notice {
  ok: boolean;
  text: string;
}

export function PanelNotice({ ok, text }: Notice) {
  return ok ? (
    <p className={styles.success} role="status">
      {text}
      <a href="/catalogo">Ver el catálogo</a>
    </p>
  ) : (
    <p className={styles.error} role="alert">
      {text}
    </p>
  );
}
