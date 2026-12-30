import { afterEach, expect, test, vi } from "vitest";

import { fetchProducts } from "./catalog";

const PRODUCT = {
  id: 1,
  name: "Carpa Cumbre 2P",
  brand: "Shelter Pro",
  price: "280000.00",
  availability: "in_stock",
};

function stubResponse(ok: boolean, body: unknown) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue({ ok, json: () => Promise.resolve(body) });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("pide la página indicada y devuelve los productos con el total", async () => {
  const fetchMock = stubResponse(true, { count: 10, results: [PRODUCT] });

  const result = await fetchProducts(2);

  expect(result).toEqual({ ok: true, count: 10, products: [PRODUCT] });
  const url = new URL(fetchMock.mock.calls[0]?.[0] as string);
  expect(url.pathname.endsWith("/catalog/products/")).toBe(true);
  expect(url.searchParams.get("page")).toBe("2");
  expect(url.searchParams.has("q")).toBe(false);
});

test("incluye el término de búsqueda cuando se indica", async () => {
  const fetchMock = stubResponse(true, { count: 1, results: [PRODUCT] });

  await fetchProducts(1, "  carpa  doble  ");

  const url = fetchMock.mock.calls[0]?.[0] as string;
  const params = new URL(url).searchParams;
  expect(params.get("page")).toBe("1");
  expect(params.get("q")).toBe("carpa  doble");
});

test("no incluye búsqueda vacía", async () => {
  const fetchMock = stubResponse(true, { count: 0, results: [] });

  await fetchProducts(1, "   ");

  const url = fetchMock.mock.calls[0]?.[0] as string;
  expect(url).toContain("page=1");
  expect(url).not.toContain("q=");
});

test("un catálogo vacío es una respuesta válida", async () => {
  stubResponse(true, { count: 0, results: [] });

  expect(await fetchProducts(1)).toEqual({ ok: true, count: 0, products: [] });
});

test.each([
  ["falta la lista", { count: 1 }],
  ["falta el total", { results: [PRODUCT] }],
  ["la respuesta no es un objeto", null],
  [
    "el precio no es un número",
    { count: 1, results: [{ ...PRODUCT, price: "gratis" }] },
  ],
  ["el precio está vacío", { count: 1, results: [{ ...PRODUCT, price: "" }] }],
  [
    "la disponibilidad es desconocida",
    { count: 1, results: [{ ...PRODUCT, availability: "otra" }] },
  ],
])("rechaza la respuesta si %s", async (_case, body) => {
  stubResponse(true, body);

  expect(await fetchProducts(1)).toEqual({ ok: false });
});

test("avisa cuando el servidor responde con error", async () => {
  stubResponse(false, { count: 1, results: [PRODUCT] });

  expect(await fetchProducts(1)).toEqual({ ok: false });
});

test("avisa cuando no hay conexión", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));

  expect(await fetchProducts(1)).toEqual({ ok: false });
});
