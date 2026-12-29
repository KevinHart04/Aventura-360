import { useEffect, useRef } from "react";

import saleSign from "../../assets/sale-sign.svg";
import type { Offer } from "./OfferCard";
import { OfferCard } from "./OfferCard";
import styles from "./Offers.module.css";

// ! Ejemplos del diseño, no son ofertas reales
// TODO HU-09: traer las ofertas, sus precios y su disponibilidad del backend
const OFFERS: Offer[] = [
  {
    name: "Olight Seeker 2 Pro",
    category: "Accesorios",
    oldPrice: "$ 210.000",
    price: "$189.000",
    discount: "10% off",
    availability: "in_stock",
  },
  {
    name: "Termo Stanley Classic 1.4L",
    category: "Accesorios",
    oldPrice: "$ 180.000",
    price: "$135.000",
    discount: "25% off",
    availability: "in_stock",
  },
];

export function Offers() {
  const panel = useRef<HTMLDivElement>(null);

  // * Al llegar desde otra página, el navegador busca #ofertas antes de que
  // * React lo dibuje: hay que bajar hasta acá a mano
  useEffect(() => {
    if (window.location.hash === "#ofertas") {
      panel.current?.scrollIntoView();
    }
  }, []);

  return (
    <section className={styles.section} aria-labelledby="offers-title">
      <div ref={panel} id="ofertas" className={styles.panel}>
        <h2 id="offers-title" className={styles.title}>
          ¡No te pierdas estas ofertas!
        </h2>
        <ul className={styles.cards}>
          {OFFERS.map((offer) => (
            <li key={offer.name}>
              <OfferCard offer={offer} />
            </li>
          ))}
        </ul>
        <img
          className={styles.sign}
          src={saleSign}
          alt=""
          width={341}
          height={341}
        />
        <p className={styles.text}>
          Aprovechá nuestros descuentos abonando con tranferencia.
        </p>
      </div>
    </section>
  );
}
