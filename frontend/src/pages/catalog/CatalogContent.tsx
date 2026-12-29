import type { ReactNode } from "react";

import type { Product } from "../../api/catalog";
import styles from "./CatalogContent.module.css";
import { useCatalog } from "./useCatalog";

interface CatalogContentProps {
  page: number;
  children: (products: Product[], count: number) => ReactNode;
}

// * Pide los productos y avisa si están cargando, si fallaron o si no hay
export function CatalogContent({ page, children }: CatalogContentProps) {
  const result = useCatalog(page);

  if (result === "loading") {
    return (
      <p className={styles.message} role="status">
        Cargando productos…
      </p>
    );
  }
  if (!result.ok) {
    return (
      <p className={styles.message} role="alert">
        No pudimos cargar el catálogo.{" "}
        <a href={window.location.pathname}>Probá de nuevo</a>
      </p>
    );
  }
  if (result.count === 0) {
    return (
      <p className={styles.message}>Todavía no hay productos en el catálogo.</p>
    );
  }
  return children(result.products, result.count);
}
