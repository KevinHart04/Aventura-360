import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { CatalogPage } from "./CatalogPage";

const PRODUCT = {
  id: 1,
  name: "Carpa Cumbre 2P",
  brand: "Shelter Pro",
  price: "280000.00",
  availability: "in_stock",
};

function renderCatalog(search: string, count: number, amount: number) {
  const results = Array.from({ length: amount }, (_, index) => ({
    ...PRODUCT,
    id: index + 1,
    name: `Producto ${String(index + 1)}`,
  }));
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ count, results }),
  });
  vi.stubGlobal("fetch", fetchMock);
  window.history.pushState({}, "", `/catalogo${search}`);
  render(<CatalogPage />);
  return fetchMock;
}

function requestedUrl(fetchMock: ReturnType<typeof vi.fn>): URL {
  return new URL(fetchMock.mock.calls[0]?.[0] as string);
}

async function pageNumbers() {
  const nav = await screen.findByRole("navigation", { name: "Páginas" });
  return within(nav)
    .getAllByRole("link")
    .map((link) => link.textContent);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.pushState({}, "", "/");
});

test("muestra los productos y cuántos hay en total", async () => {
  renderCatalog("", 49, 9);

  expect(await screen.findAllByRole("article")).toHaveLength(9);
  expect(screen.getByText(/Mostrando/)).toHaveTextContent(
    "Mostrando 1-9 de 49 productos",
  );
});

test("la última página cuenta solo los productos que tiene", async () => {
  const fetchMock = renderCatalog("?pagina=6", 49, 4);

  expect(await screen.findByText(/Mostrando/)).toHaveTextContent(
    "Mostrando 46-49 de 49 productos",
  );
  expect(requestedUrl(fetchMock).searchParams.get("page")).toBe("6");
  expect(
    screen.queryByRole("link", { name: "Página siguiente" }),
  ).not.toBeInTheDocument();
});

test("la primera página enlaza a las siguientes", async () => {
  renderCatalog("", 49, 9);

  expect(await pageNumbers()).toEqual(["1", "2", "3", "4", ""]);
  expect(screen.getByRole("link", { name: "1" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(
    screen.getByRole("link", { name: "Página siguiente" }),
  ).toHaveAttribute("href", "?pagina=2");
  expect(screen.getByText("...")).toBeInTheDocument();
});

test("los números acompañan a la página actual", async () => {
  renderCatalog("?pagina=4", 49, 9);

  expect(await pageNumbers()).toEqual(["3", "4", "5", "6", ""]);
  expect(screen.queryByText("...")).not.toBeInTheDocument();
});

test("no muestra la paginación si todo entra en una página", async () => {
  renderCatalog("", 1, 1);

  expect(await screen.findByText(/Mostrando/)).toHaveTextContent(
    "Mostrando 1-1 de 1 producto",
  );
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
});

test.each(["?pagina=abc", "?pagina=0", "?pagina=-2", "?pagina=1.5"])(
  "con %s muestra la primera página",
  async (search) => {
    const fetchMock = renderCatalog(search, 1, 1);

    expect(await screen.findByRole("article")).toBeInTheDocument();
    expect(requestedUrl(fetchMock).searchParams.get("page")).toBe("1");
  },
);

test("avisa cuando el catálogo está vacío", async () => {
  renderCatalog("", 0, 0);

  expect(
    await screen.findByText("Todavía no hay productos en el catálogo."),
  ).toBeInTheDocument();
  expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
});

test("busca productos y conserva el término al paginar", async () => {
  const fetchMock = renderCatalog("?q=carpa&pagina=2", 20, 9);

  expect(await screen.findByText(/Mostrando/)).toHaveTextContent(
    "Mostrando 10-18 de 20 productos",
  );
  const url = requestedUrl(fetchMock);
  expect(url.searchParams.get("page")).toBe("2");
  expect(url.searchParams.get("q")).toBe("carpa");
  expect(screen.getByRole("link", { name: "1" })).toHaveAttribute(
    "href",
    "?q=carpa&pagina=1",
  );
  expect(
    screen.getByRole("link", { name: "Página siguiente" }),
  ).toHaveAttribute("href", "?q=carpa&pagina=3");
});

test("avisa cuando no hay resultados para la búsqueda", async () => {
  const fetchMock = renderCatalog("?q=kayak", 0, 0);

  expect(
    await screen.findByText('No encontramos productos para "kayak".'),
  ).toBeInTheDocument();
  expect(requestedUrl(fetchMock).searchParams.get("q")).toBe("kayak");
});

test("avisa mientras carga", () => {
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => undefined)));

  render(<CatalogPage />);

  expect(screen.getByRole("status")).toHaveTextContent("Cargando productos…");
});

test("avisa cuando el catálogo no se puede cargar", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
  window.history.pushState({}, "", "/catalogo?pagina=2&q=carpa");

  render(<CatalogPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No pudimos cargar el catálogo.",
  );
  expect(screen.getByRole("link", { name: "Probá de nuevo" })).toHaveAttribute(
    "href",
    "/catalogo?pagina=2&q=carpa",
  );
});
