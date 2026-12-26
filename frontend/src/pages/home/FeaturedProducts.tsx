import chevronIcon from "../../assets/icon-chevron-orange.svg";
import { CatalogContent } from "../catalog/CatalogContent";
import type { CardLook } from "../catalog/ProductCard";
import { ProductCard } from "../catalog/ProductCard";
import styles from "./FeaturedProducts.module.css";

// ? Se destacan los primeros del catálogo, hasta definir cómo se eligen.
// ! Los distintivos y el corazón naranja van por posición, como en el diseño:
// ! todavía no dicen nada real del producto
const LOOKS: CardLook[] = [
  { tone: "sage", tag: { text: "Nuevo", color: "green" } },
  { tone: "cream" },
  {
    tone: "sand",
    tag: { text: "Más vendido", color: "orange" },
    highlighted: true,
  },
  { tone: "white" },
];

export function FeaturedProducts() {
  return (
    <section className={styles.section} aria-labelledby="featured-title">
      <div className={styles.heading}>
        <div>
          <h2 id="featured-title" className={styles.title}>
            Selección Destacada
          </h2>
          <p className={styles.text}>
            Equipamiento probado en los terrenos más exigentes.
          </p>
        </div>
        <a className={styles.link} href="/catalogo">
          Ver todo el catálogo
          <img src={chevronIcon} alt="" width={16} height={16} />
        </a>
      </div>
      <div className={styles.products}>
        <CatalogContent page={1}>
          {(products) => (
            <ul className={styles.grid}>
              {products.slice(0, LOOKS.length).map((product, index) => (
                <li key={product.id}>
                  <ProductCard product={product} look={LOOKS[index]} />
                </li>
              ))}
            </ul>
          )}
        </CatalogContent>
      </div>
    </section>
  );
}
