import { useCallback, useEffect, useState } from "react";

import { fetchAdminProducts } from "../../api/adminProducts";
import type {
  AdminProduct,
  AdminProductsResult,
} from "../../api/adminProducts";

export function useAdminProducts(page: number) {
  const [result, setResult] = useState<AdminProductsResult | "loading">(
    "loading",
  );

  useEffect(() => {
    void fetchAdminProducts(page).then(setResult);
  }, [page]);

  const replaceProduct = useCallback((changed: AdminProduct) => {
    setResult((current) =>
      current === "loading" || !current.ok
        ? current
        : {
            ...current,
            products: current.products.map((product) =>
              product.id === changed.id ? changed : product,
            ),
          },
    );
  }, []);

  return { result, replaceProduct };
}
