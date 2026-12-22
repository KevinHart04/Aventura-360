import { useEffect, useState } from "react";

import { fetchProducts } from "../../api/catalog";
import type { CatalogResult } from "../../api/catalog";

export function useCatalog(page: number) {
  const [result, setResult] = useState<CatalogResult | "loading">("loading");

  useEffect(() => {
    void fetchProducts(page).then(setResult);
  }, [page]);

  return result;
}
