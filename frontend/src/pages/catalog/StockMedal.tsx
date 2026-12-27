import type { Availability } from "../../api/catalog";
import styles from "./StockMedal.module.css";

interface StockMedalProps {
  availability: Availability;
}

// Note: con stock normal no muestra nada a propósito, lo decidió el equipo.
// * El número va fijo porque la API no manda el stock exacto, solo el estado
export function StockMedal({ availability }: StockMedalProps) {
  if (availability === "last_unit") {
    return (
      <p className={styles.lastUnit}>
        Queda <span className={styles.amount}>1</span>
      </p>
    );
  }
  if (availability === "out_of_stock") {
    return <p className={styles.outOfStock}>Sin stock</p>;
  }
  return null;
}
