import type { ReactNode } from "react";

import type { Product } from "../../api/catalog";
import styles from "./CatalogContent.module.css";
import { useCatalog } from "./useCatalog";

interface CatalogContentProps {
  page: number;
  query?: string;
  children: (products: Product[], count: number) => ReactNode;
}

function retryHref(): string {
  const params = new URLSearchParams(window.location.search);
  params.delete("pagina");
  const search = params.toString();
  return `${window.location.pathname}${search ? `?${search}` : ""}`;
}

// * Pide los productos y avisa si están cargando, si fallaron o si no hay
export function CatalogContent({
  page,
  query = "",
  children,
}: CatalogContentProps) {
  const result = useCatalog(page, query);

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
        No pudimos cargar el catálogo. <a href={retryHref()}>Probá de nuevo</a>
      </p>
    );
  }
  if (result.count === 0) {
    return (
      <p className={styles.message}>
        {query
          ? `No encontramos productos para "${query}".`
          : "Todavía no hay productos en el catálogo."}
      </p>
    );
  }
  return children(result.products, result.count);
}
