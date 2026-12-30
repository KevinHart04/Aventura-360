import type {
  AdminProduct,
  ProductChangeResult,
} from "../../api/adminProducts";
import { ProductRow } from "./ProductRow";
import styles from "./ProductTable.module.css";

interface ProductTableProps {
  products: AdminProduct[];
  count: number;
  onResult: (product: AdminProduct, result: ProductChangeResult) => void;
}

export function ProductTable({ products, count, onResult }: ProductTableProps) {
  return (
    <div className={styles.card}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Producto</th>
            <th scope="col">SKU</th>
            <th scope="col">Categoría</th>
            <th scope="col">Precio</th>
            <th scope="col">Stock</th>
            <th scope="col">Estado</th>
            <th className={styles.actions} scope="col">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              onResult={onResult}
            />
          ))}
        </tbody>
      </table>
      <p className={styles.count}>
        {count} {count === 1 ? "producto" : "productos"}
      </p>
    </div>
  );
}
