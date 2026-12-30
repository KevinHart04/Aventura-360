import { useEffect, useState } from "react";

import { fetchProducts } from "../../api/catalog";
import type { CatalogResult } from "../../api/catalog";

export function useCatalog(page: number, query: string) {
  const [result, setResult] = useState<CatalogResult | "loading">("loading");

  useEffect(() => {
    void fetchProducts(page, query).then(setResult);
  }, [page, query]);

  return result;
}
