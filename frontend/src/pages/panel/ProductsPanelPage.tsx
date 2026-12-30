import { PanelLayout } from "./PanelLayout";
import { ProductsContent } from "./ProductsContent";
import styles from "./ProductsPanelPage.module.css";

function readPage(): number {
  const value = new URLSearchParams(window.location.search).get("pagina");
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function ProductsPanelPage() {
  return (
    <PanelLayout>
      <h1 className={styles.title}>Productos y Stock</h1>
      <p className={styles.subtitle}>
        Gestioná tu catálogo, precios y niveles de inventario.
      </p>
      <ProductsContent page={readPage()} />
    </PanelLayout>
  );
}
