import { useState } from "react";

import { ADMIN_PAGE_SIZE } from "../../api/adminProducts";
import type {
  AdminProduct,
  ProductChangeResult,
} from "../../api/adminProducts";
import placeholderImage from "../../assets/product-placeholder.svg";
import { Pagination } from "../catalog/Pagination";
import { PanelNotice } from "./PanelNotice";
import type { Notice } from "./PanelNotice";
import styles from "./ProductsContent.module.css";
import { ProductTable } from "./ProductTable";
import { useAdminProducts } from "./useAdminProducts";

interface ProductsContentProps {
  page: number;
}

function describeChange(
  { name, is_active: wasActive }: AdminProduct,
  change: ProductChangeResult,
): string {
  if (!change.ok) {
    return `No pudimos ${wasActive ? "deshabilitar" : "habilitar"} ${name}. ${change.reason}`;
  }
  return wasActive
    ? `${name} se deshabilitó. Ya no se ve en el catálogo.`
    : `${name} se habilitó. Ya se ve en el catálogo.`;
}

export function ProductsContent({ page }: ProductsContentProps) {
  const { result, replaceProduct } = useAdminProducts(page);
  const [notice, setNotice] = useState<Notice | null>(null);

  function showResult(product: AdminProduct, change: ProductChangeResult) {
    if (change.ok) {
      replaceProduct(change.product);
    }
    setNotice({ ok: change.ok, text: describeChange(product, change) });
  }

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
        No pudimos cargar los productos.{" "}
        <a href={window.location.pathname}>Probá de nuevo</a>
      </p>
    );
  }
  if (result.count === 0) {
    return (
      <div className={styles.message}>
        <img src={placeholderImage} alt="" width={120} height={120} />
        <h2 className={styles.emptyTitle}>Todavía no hay productos</h2>
        <p>Cuando se cargue el primero, va a aparecer acá.</p>
      </div>
    );
  }
  return (
    <>
      {notice ? <PanelNotice {...notice} /> : null}
      <ProductTable
        products={result.products}
        count={result.count}
        onResult={showResult}
      />
      <Pagination
        page={page}
        totalPages={Math.ceil(result.count / ADMIN_PAGE_SIZE)}
      />
    </>
  );
}
