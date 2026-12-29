import arrowIcon from "../../assets/icon-arrow-right.svg";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <header className={styles.hero}>
      <div className={styles.content}>
        <h1 className={styles.title}>
          Equipate para. <br />
          Ir más lejos.
        </h1>
        <p className={styles.text}>
          Equipamiento premium para cada aventura. Diseñado para resistir la
          naturaleza salvaje.
        </p>
        <a className={styles.button} href="/catalogo">
          Comprar ahora
          <img src={arrowIcon} alt="" width={16} height={16} />
        </a>
      </div>
    </header>
  );
}
