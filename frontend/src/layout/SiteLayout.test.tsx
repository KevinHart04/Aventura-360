import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { SiteLayout } from "./SiteLayout";

function renderLayout(path: string) {
  window.history.pushState({}, "", path);
  render(
    <SiteLayout>
      <main>Contenido</main>
    </SiteLayout>,
  );
  return {
    header: within(screen.getByRole("banner")),
    footer: within(screen.getByRole("contentinfo")),
  };
}

afterEach(() => {
  cleanup();
  window.history.pushState({}, "", "/");
});

test("el menú lleva al inicio, al catálogo y a la cuenta", () => {
  const { header } = renderLayout("/catalogo");

  expect(
    header.getByRole("link", { name: "Aventura 360, ir al inicio" }),
  ).toHaveAttribute("href", "/");
  expect(header.getByRole("link", { name: "Catálogo" })).toHaveAttribute(
    "href",
    "/catalogo",
  );
  expect(header.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute(
    "href",
    "/login",
  );
  expect(screen.getByRole("main")).toHaveTextContent("Contenido");
});

test("el menú marca el catálogo solo cuando estás ahí", () => {
  const { header } = renderLayout("/catalogo");
  expect(header.getByRole("link", { name: "Catálogo" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  cleanup();

  const home = renderLayout("/");
  expect(
    home.header.getByRole("link", { name: "Catálogo" }),
  ).not.toHaveAttribute("aria-current");
});

test.each(["Ofertas", "Buscar", "Carrito"])(
  "%s avisa que llega próximamente y no lleva a ningún lado",
  (name) => {
    const { header } = renderLayout("/");

    expect(
      header.getByRole("button", { name: `${name} (próximamente)` }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(header.queryByRole("link", { name })).not.toBeInTheDocument();
  },
);

test("el pie solo enlaza a páginas que existen", () => {
  const { footer } = renderLayout("/");

  expect(
    footer
      .getAllByRole("link")
      .map((link) => [link.textContent, link.getAttribute("href")]),
  ).toEqual([
    ["Inicio", "/"],
    ["Catálogo", "/catalogo"],
    ["Iniciar sesión", "/login"],
    ["Crear cuenta", "/registro"],
  ]);
});
