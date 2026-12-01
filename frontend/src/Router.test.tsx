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

test("muestra el inicio en cualquier otra ruta", () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));

  render(<Router />);

  expect(
    screen.getByRole("heading", { name: "Ecommerce" }),
  ).toBeInTheDocument();
});
