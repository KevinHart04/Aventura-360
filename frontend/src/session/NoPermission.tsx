import lockIcon from "../assets/icon-lock.svg";
import { SiteLayout } from "../layout/SiteLayout";
import styles from "./NoPermission.module.css";

export function NoPermission() {
  return (
    <SiteLayout>
      <main className={styles.page}>
        <img src={lockIcon} alt="" width={58} height={58} />
        <h1 className={styles.title}>No tenés permiso para entrar acá</h1>
        <p className={styles.text}>
          Esta parte es solo para administradores de Aventura 360.
        </p>
        <a className={styles.back} href="/">
          Volver a la tienda
        </a>
      </main>
    </SiteLayout>
  );
}
