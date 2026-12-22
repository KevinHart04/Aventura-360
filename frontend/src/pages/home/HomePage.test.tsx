import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { HomePage } from "./HomePage";

function renderHome(amount: number) {
  const results = Array.from({ length: amount }, (_, index) => ({
    id: index + 1,
    name: `Producto ${String(index + 1)}`,
    brand: "Shelter Pro",
    price: "280000.00",
    availability: "in_stock",
  }));
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ count: amount, results }),
    }),
  );
  render(<HomePage />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("la portada lleva al catálogo", async () => {
  renderHome(1);

  expect(
    screen.getByRole("heading", { level: 1, name: /Equipate para/ }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Comprar ahora" })).toHaveAttribute(
    "href",
    "/catalogo",
  );
  expect(await screen.findByRole("article")).toBeInTheDocument();
});

test("muestra las cuatro actividades", async () => {
  renderHome(1);

  const activities = screen.getByRole("region", {
    name: "¿Qué aventura buscás hoy?",
  });
  expect(
    within(activities)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(["Camping", "Trekking", "Senderismo", "Alpinismo"]);
  expect(await screen.findByRole("article")).toBeInTheDocument();
});

test("destaca solo los primeros cuatro productos", async () => {
  renderHome(9);

  const cards = await screen.findAllByRole("article");
  expect(cards).toHaveLength(4);
  expect(cards[3]).toHaveTextContent("Producto 4");
  expect(
    screen.getByRole("link", { name: "Ver todo el catálogo" }),
  ).toHaveAttribute("href", "/catalogo");
});

test("avisa si todavía no hay productos", async () => {
  renderHome(0);

  expect(
    await screen.findByText("Todavía no hay productos en el catálogo."),
  ).toBeInTheDocument();
});

test("si fallan los productos, el resto del inicio se sigue viendo", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));

  render(<HomePage />);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No pudimos cargar el catálogo.",
  );
  expect(screen.getByRole("link", { name: "Probá de nuevo" })).toHaveAttribute(
    "href",
    "/",
  );
  expect(
    screen.getByRole("link", { name: "Comprar ahora" }),
  ).toBeInTheDocument();
});
