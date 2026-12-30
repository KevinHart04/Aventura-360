import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { Router } from "./Router";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.pushState({}, "", "/");
});

test("muestra la página de registro en /registro", () => {
  window.history.pushState({}, "", "/registro");

  render(<Router />);

  expect(
    screen.getByRole("heading", { name: "Unite a la aventura." }),
  ).toBeInTheDocument();
});

test("muestra el catálogo en /catalogo", () => {
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => undefined)));
  window.history.pushState({}, "", "/catalogo");

  render(<Router />);

  expect(screen.getByRole("heading", { name: "Catálogo" })).toBeInTheDocument();
});

test("muestra el inicio en cualquier otra ruta", () => {
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => undefined)));

  render(<Router />);

  expect(
    screen.getByRole("heading", { name: /Equipate para/ }),
  ).toBeInTheDocument();
});

test.each(["/", "/catalogo"])("%s tiene menú y pie de página", (path) => {
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => undefined)));
  window.history.pushState({}, "", path);

  render(<Router />);

  expect(
    screen.getByRole("link", { name: "Aventura 360, ir al inicio" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("contentinfo")).toBeInTheDocument();
});

test("un comprador no puede entrar al panel de productos", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      Response.json({
        id: 2,
        email: "leo@example.com",
        first_name: "Leo",
        last_name: "Sosa",
        is_staff: false,
      }),
    ),
  );
  window.history.pushState({}, "", "/panel/productos");

  render(<Router />);

  expect(
    await screen.findByRole("heading", {
      name: "No tenés permiso para entrar acá",
    }),
  ).toBeInTheDocument();
});
