import alpinismoIcon from "../../assets/icon-alpinismo.svg";
import campingIcon from "../../assets/icon-camping.svg";
import senderismoIcon from "../../assets/icon-senderismo.svg";
import trekkingIcon from "../../assets/icon-trekking.svg";
import styles from "./Activities.module.css";

// ? Provisorias: todavía no filtran, todas llevan al catálogo completo
const ACTIVITIES = [
  { name: "Camping", detail: "Refugio y descanso", icon: campingIcon },
  { name: "Trekking", detail: "Larga distancia", icon: trekkingIcon },
  { name: "Senderismo", detail: "Rutas cortas", icon: senderismoIcon },
  { name: "Alpinismo", detail: "Alta montaña", icon: alpinismoIcon },
];

export function Activities() {
  return (
    <section className={styles.section} aria-labelledby="activities-title">
      <h2 id="activities-title" className={styles.title}>
        ¿Qué aventura buscás hoy?
      </h2>
      <p className={styles.text}>
        Elegí tu actividad y te mostraremos el equipamiento ideal para tu
        próximo desafío.
      </p>
      <ul className={styles.grid}>
        {ACTIVITIES.map(({ name, detail, icon }) => (
          <li key={name}>
            <a className={styles.card} href="/catalogo">
              <img src={icon} alt="" width={48} height={48} />
              <h3 className={styles.name}>{name}</h3>
              <p className={styles.detail}>{detail}</p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
