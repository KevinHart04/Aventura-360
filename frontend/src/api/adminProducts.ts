import { API_URL, fetchCsrfToken, isRecord, isStringArray } from "./auth";
import { isPrice } from "./catalog";

export const ADMIN_PAGE_SIZE = 20; // Igual que page_size en el backend

export interface AdminProduct {
  id: number;
  sku: string | null;
  name: string;
  category: string;
  price: string;
  stock: number;
  is_active: boolean;
}

export type AdminProductsResult =
  { ok: true; count: number; products: AdminProduct[] } | { ok: false };

function isAdminProduct(value: unknown): value is AdminProduct {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    (value.sku === null || typeof value.sku === "string") &&
    typeof value.name === "string" &&
    typeof value.category === "string" &&
    isPrice(value.price) &&
    typeof value.stock === "number" &&
    typeof value.is_active === "boolean"
  );
}

function parseAdminProducts(body: unknown): AdminProductsResult {
  if (
    !isRecord(body) ||
    typeof body.count !== "number" ||
    !Array.isArray(body.results) ||
    !body.results.every(isAdminProduct)
  ) {
    return { ok: false };
  }
  return { ok: true, count: body.count, products: body.results };
}

export async function fetchAdminProducts(
  page: number,
): Promise<AdminProductsResult> {
  try {
    const response = await fetch(
      `${API_URL}/catalog/admin/products/?page=${String(page)}`,
      { credentials: "include" },
    );
    if (!response.ok) {
      return { ok: false };
    }
    return parseAdminProducts(await response.json());
  } catch {
    return { ok: false };
  }
}

export type ProductChangeResult =
  { ok: true; product: AdminProduct } | { ok: false; reason: string };

const RETRY = "Probá de nuevo.";

function readReason(status: number, body: unknown): string {
  if (status === 401 || status === 403) {
    return "Recargá la página para comprobar tu sesión.";
  }
  const messages = isRecord(body)
    ? Object.values(body).find(isStringArray)
    : [];
  return messages?.[0] ?? RETRY;
}

export async function setProductActive(
  id: number,
  active: boolean,
): Promise<ProductChangeResult> {
  try {
    const csrfToken = await fetchCsrfToken();
    const response = await fetch(
      `${API_URL}/catalog/admin/products/${String(id)}/${active ? "enable" : "disable"}/`,
      {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRFToken": csrfToken },
      },
    );
    const body: unknown = await response.json().catch(() => null);
    return response.ok && isAdminProduct(body)
      ? { ok: true, product: body }
      : { ok: false, reason: readReason(response.status, body) };
  } catch {
    return { ok: false, reason: RETRY };
  }
}
