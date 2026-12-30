import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { ProductsPanelPage } from "./ProductsPanelPage";

const TENT = {
  id: 1,
  sku: "CAR-001",
  name: "Carpa Cumbre 2P",
  brand: "Shelter Pro",
  category: "camping",
  description: "Para dos personas",
  price: "280000.00",
  stock: 5,
  is_active: true,
};

const OLD_LAMP = {
  ...TENT,
  id: 2,
  sku: null,
  name: "Linterna Frontal 500lm",
  category: "",
  price: "62000.50",
  stock: 0,
  is_active: false,
};

function renderPanel(body: unknown, search = "") {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(body));
  vi.stubGlobal("fetch", fetchMock);
  window.history.pushState({}, "", `/panel/productos${search}`);
  render(<ProductsPanelPage />);
  return fetchMock;
}

async function cellsOf(name: string) {
  const row = await screen.findByRole("row", { name: new RegExp(name) });
  return within(row)
    .getAllByRole("cell")
    .slice(0, 5)
    .map((cell) => cell.textContent);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.pushState({}, "", "/");
});

test("muestra los datos de cada producto en la tabla", async () => {
  const fetchMock = renderPanel({ count: 1, results: [TENT] });

  expect(await cellsOf("Carpa Cumbre 2P")).toEqual([
    "CAR-001",
    "Camping",
    "$\u00a0280.000",
    "5 u.",
    "Publicado",
  ]);
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringMatching(/\/catalog\/admin\/products\/\?page=1$/),
    { credentials: "include" },
  );
});

test("un producto viejo se ve sin SKU ni categoría", async () => {
  renderPanel({ count: 1, results: [{ ...OLD_LAMP, is_active: true }] });

  expect(await cellsOf("Linterna Frontal 500lm")).toEqual([
    "Sin SKU",
    "Sin categoría",
    "$\u00a062.000,50",
    "0 u.Agotado",
    "Publicado",
  ]);
});

test("los deshabilitados quedan en la misma lista, con su etiqueta", async () => {
  renderPanel({ count: 2, results: [TENT, OLD_LAMP] });

  expect((await cellsOf("Linterna Frontal 500lm"))[4]).toBe("Deshabilitado");
  expect((await cellsOf("Carpa Cumbre 2P"))[4]).toBe("Publicado");
});

test("pide la página de la dirección y enlaza a las demás", async () => {
  const fetchMock = renderPanel({ count: 45, results: [TENT] }, "?pagina=2");

  expect(
    await screen.findByRole("link", { name: "Página siguiente" }),
  ).toHaveAttribute("href", "?pagina=3");
  expect(screen.getByText("45 productos")).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringMatching(/\?page=2$/),
    expect.anything(),
  );
});

test.each(["?pagina=abc", "?pagina=0", "?pagina=1.5"])(
  "con %s muestra la primera página",
  async (search) => {
    const fetchMock = renderPanel({ count: 1, results: [TENT] }, search);

    expect(await screen.findByText("1 producto")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\?page=1$/),
      expect.anything(),
    );
  },
);

test("avisa mientras carga", () => {
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => undefined)));

  render(<ProductsPanelPage />);

  expect(
    screen.getByRole("heading", { name: "Productos y Stock" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Cargando productos…");
});

test("avisa cuando todavía no hay productos", async () => {
  renderPanel({ count: 0, results: [] });

  expect(
    await screen.findByRole("heading", { name: "Todavía no hay productos" }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test.each([
  ["el servidor falla", () => Response.json({}, { status: 500 })],
  [
    "la respuesta es inválida",
    () => Response.json({ count: 1, results: [{}] }),
  ],
  ["no hay conexión", () => Promise.reject(new Error("network"))],
])("si %s avisa y deja reintentar", async (_case, respond) => {
  vi.stubGlobal("fetch", vi.fn().mockImplementation(respond));
  window.history.pushState({}, "", "/panel/productos?pagina=2");

  render(<ProductsPanelPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No pudimos cargar los productos.",
  );
  expect(screen.getByRole("link", { name: "Probá de nuevo" })).toHaveAttribute(
    "href",
    "/panel/productos",
  );
});
