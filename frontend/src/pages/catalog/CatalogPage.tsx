import { CatalogContent } from "./CatalogContent";
import styles from "./CatalogPage.module.css";
import { ProductList } from "./ProductList";

function readPage(): number {
  const value = new URLSearchParams(window.location.search).get("pagina");
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

function readQuery(): string {
  return new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
}

export function CatalogPage() {
  const page = readPage();
  const query = readQuery();

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <h1 className={styles.hiddenTitle}>Catálogo</h1>
        <CatalogContent page={page} query={query}>
          {(products, count) => (
            <ProductList
              page={page}
              count={count}
              products={products}
              query={query}
            />
          )}
        </CatalogContent>
      </div>
    </main>
  );
}
