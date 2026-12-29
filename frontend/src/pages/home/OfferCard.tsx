import type { Availability } from "../../api/catalog";
import placeholderImage from "../../assets/product-placeholder.svg";
import { FavoriteButton } from "../catalog/FavoriteButton";
import { ProductTag } from "../catalog/ProductTag";
import { StockMedal } from "../catalog/StockMedal";
import styles from "./OfferCard.module.css";

export interface Offer {
  name: string;
  category: string;
  oldPrice: string;
  price: string;
  discount: string;
  availability: Availability;
}

interface OfferCardProps {
  offer: Offer;
}

export function OfferCard({ offer }: OfferCardProps) {
  const soldOut = offer.availability === "out_of_stock";

  return (
    <article className={styles.card}>
      <div className={styles.imageArea}>
        <img
          className={soldOut ? styles.soldOutImage : styles.image}
          src={placeholderImage}
          alt=""
        />
        <ProductTag text="Oferta" color="blue" />
        <StockMedal availability={offer.availability} />
      </div>
      <div className={styles.info}>
        <FavoriteButton productName={offer.name} />
        <p className={styles.brand}>{offer.category}</p>
        <h3 className={styles.name}>{offer.name}</h3>
        <p className={styles.discount}>{offer.discount}</p>
        <p className={styles.prices}>
          <s className={styles.oldPrice}>
            <span className={styles.hidden}>Antes </span>
            {offer.oldPrice}
          </s>
          <span className={soldOut ? styles.soldOutPrice : styles.price}>
            <span className={styles.hidden}>Ahora </span>
            {offer.price}
          </span>
        </p>
      </div>
    </article>
  );
}
