import type { Product } from "../../api/catalog";
import placeholderImage from "../../assets/product-placeholder.svg";
import { FavoriteButton } from "./FavoriteButton";
import styles from "./ProductCard.module.css";
import { ProductTag } from "./ProductTag";
import { StockMedal } from "./StockMedal";

const PRICE_FORMAT = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  trailingZeroDisplay: "stripIfInteger",
});

// * Detalles del diseño que solo llevan los destacados del inicio
export interface CardLook {
  tone: "sage" | "cream" | "sand" | "white";
  tag?: { text: string; color: "green" | "orange" };
  highlighted?: boolean;
}

interface ProductCardProps {
  product: Product;
  look?: CardLook | undefined;
}

export function ProductCard({ product, look }: ProductCardProps) {
  // * Agotado no se oculta: la HU-04 pide que siga visible, solo se atenúa
  const soldOut = product.availability === "out_of_stock";

  return (
    <article className={styles.card}>
      <div className={styles.imageArea}>
        <img
          className={soldOut ? styles.soldOutImage : styles.image}
          src={placeholderImage}
          alt=""
        />
        {look?.tag ? <ProductTag {...look.tag} /> : null}
        <StockMedal availability={product.availability} />
      </div>
      <div className={styles[look?.tone ?? "cream"]}>
        {look ? (
          <FavoriteButton
            productName={product.name}
            highlighted={look.highlighted ?? false}
          />
        ) : null}
        <p className={styles.brand}>{product.brand}</p>
        <h2 className={styles.name}>{product.name}</h2>
        <p className={soldOut ? styles.soldOutPrice : styles.price}>
          {PRICE_FORMAT.format(Number(product.price))}
        </p>
      </div>
    </article>
  );
}
