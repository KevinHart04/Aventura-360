import chevronIcon from "../../assets/icon-chevron-orange.svg";
import { CatalogContent } from "../catalog/CatalogContent";
import { ProductCard } from "../catalog/ProductCard";
import styles from "./FeaturedProducts.module.css";

const FEATURED_AMOUNT = 4; // ? Los primeros del catálogo, hasta definir cómo se eligen

export function FeaturedProducts() {
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <div>
          <h2 className={styles.title}>Selección Destacada</h2>
          <p className={styles.text}>
            Equipamiento probado en los terrenos más exigentes.
          </p>
        </div>
        <a className={styles.link} href="/catalogo">
          Ver todo el catálogo
          <img src={chevronIcon} alt="" width={16} height={16} />
        </a>
      </div>
      <CatalogContent page={1}>
        {(products) => (
          <ul className={styles.grid}>
            {products.slice(0, FEATURED_AMOUNT).map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </CatalogContent>
    </section>
  );
}
