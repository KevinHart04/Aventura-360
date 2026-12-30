import { API_URL, isRecord } from "./auth";

export const PAGE_SIZE = 9; // Igual que page_size en el backend

const AVAILABILITIES = ["in_stock", "last_unit", "out_of_stock"] as const;

export type Availability = (typeof AVAILABILITIES)[number];

export interface Product {
  id: number;
  name: string;
  brand: string;
  price: string;
  availability: Availability;
}

export type CatalogResult =
  { ok: true; count: number; products: Product[] } | { ok: false };

function isPrice(value: unknown): value is string {
  return typeof value === "string" && /^\d+(\.\d+)?$/.test(value);
}

function isProduct(value: unknown): value is Product {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    typeof value.brand === "string" &&
    isPrice(value.price) &&
    AVAILABILITIES.some((option) => option === value.availability)
  );
}

function parseCatalog(body: unknown): CatalogResult {
  if (
    !isRecord(body) ||
    typeof body.count !== "number" ||
    !Array.isArray(body.results) ||
    !body.results.every(isProduct)
  ) {
    return { ok: false };
  }
  return { ok: true, count: body.count, products: body.results };
}

export async function fetchProducts(
  page: number,
  query = "",
): Promise<CatalogResult> {
  try {
    const params = new URLSearchParams({ page: String(page) });
    const term = query.trim();
    if (term) {
      params.set("q", term);
    }
    const response = await fetch(
      `${API_URL}/catalog/products/?${params.toString()}`,
    );
    if (!response.ok) {
      return { ok: false };
    }
    return parseCatalog(await response.json());
  } catch {
    return { ok: false };
  }
}
