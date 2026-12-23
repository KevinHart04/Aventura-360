import type { Product } from "../../api/catalog";
import placeholderImage from "../../assets/product-placeholder.svg";
import styles from "./ProductCard.module.css";

const PRICE_FORMAT = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  trailingZeroDisplay: "stripIfInteger",
});

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.imageArea}>
        <img className={styles.image} src={placeholderImage} alt="" />
      </div>
      <div className={styles.info}>
        <p className={styles.brand}>{product.brand}</p>
        <h2 className={styles.name}>{product.name}</h2>
        <p className={styles.price}>
          {PRICE_FORMAT.format(Number(product.price))}
        </p>
      </div>
    </article>
  );
}
