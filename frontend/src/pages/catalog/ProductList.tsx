import { PAGE_SIZE } from "../../api/catalog";
import type { Product } from "../../api/catalog";
import styles from "./CatalogPage.module.css";
import { Pagination } from "./Pagination";
import { ProductCard } from "./ProductCard";

interface ProductListProps {
  page: number;
  count: number;
  products: Product[];
  query: string;
}

export function ProductList({
  page,
  count,
  products,
  query,
}: ProductListProps) {
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = first + products.length - 1;

  return (
    <>
      <p className={styles.summary}>
        Mostrando{" "}
        <strong className={styles.range}>
          {first}-{last}
        </strong>{" "}
        de <strong>{count}</strong> {count === 1 ? "producto" : "productos"}
      </p>
      <ul className={styles.grid}>
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
      <Pagination
        page={page}
        totalPages={Math.ceil(count / PAGE_SIZE)}
        query={query}
      />
    </>
  );
}
