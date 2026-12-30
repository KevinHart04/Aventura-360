import type {
  AdminProduct,
  ProductChangeResult,
} from "../../api/adminProducts";
import placeholderImage from "../../assets/product-placeholder.svg";
import { formatPrice } from "../../formatPrice";
import { ProductAction } from "./ProductAction";
import styles from "./ProductRow.module.css";

const CATEGORY_NAMES: Partial<Record<string, string>> = {
  "": "Sin categoría",
  camping: "Camping",
  trekking: "Trekking",
  alpinismo: "Alpinismo",
};

interface ProductRowProps {
  product: AdminProduct;
  onResult: (product: AdminProduct, result: ProductChangeResult) => void;
}

export function ProductRow({ product, onResult }: ProductRowProps) {
  return (
    <tr className={product.is_active ? styles.row : styles.disabledRow}>
      <th scope="row">
        <span className={styles.product}>
          <img
            className={styles.image}
            src={placeholderImage}
            alt=""
            width={40}
            height={40}
          />
          {product.name}
        </span>
      </th>
      <td>{product.sku ?? "Sin SKU"}</td>
      <td>{CATEGORY_NAMES[product.category] ?? product.category}</td>
      <td className={styles.price}>{formatPrice(product.price)}</td>
      <td>
        {product.stock} u.
        {product.stock === 0 ? (
          <span className={styles.soldOut}>Agotado</span>
        ) : null}
      </td>
      <td>
        <span
          className={product.is_active ? styles.published : styles.disabled}
        >
          {product.is_active ? "Publicado" : "Deshabilitado"}
        </span>
      </td>
      <td className={styles.actions}>
        <ProductAction product={product} onResult={onResult} />
      </td>
    </tr>
  );
}
