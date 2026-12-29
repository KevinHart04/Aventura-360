import styles from "./Ticker.module.css";

// ! Textos del diseño: confirmar las promociones antes de publicar la tienda
const MESSAGES = [
  "Nuevas linternas LED de alta potencia",
  "Ofertas especiales en carpas",
  "Hasta 30% OFF en Botas de Trekking",
  "Envíos a todo el país",
  "Nuevas linternas LED de alta potencia",
  "🎁 12 Cuotas sin interés con Visa",
];

export function Ticker() {
  const items = MESSAGES.map((message, position) => (
    <li key={`${String(position)}-${message}`}>{message}</li>
  ));

  return (
    <div className={styles.ticker}>
      <ul className={styles.messages}>{items}</ul>
      {/* Copia para que la cinta dé la vuelta sin cortes */}
      <ul className={styles.messages} aria-hidden="true">
        {items}
      </ul>
    </div>
  );
}
