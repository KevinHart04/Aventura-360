import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { AdminOnly } from "./AdminOnly";

const ADMIN = {
  id: 1,
  email: "ana@example.com",
  first_name: "Ana",
  last_name: "Paz",
  is_staff: true,
};

function renderAs(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(body, { status }));
  const replace = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("location", { pathname: "/panel/productos", replace });
  render(
    <AdminOnly>
      <p>Contenido privado</p>
    </AdminOnly>,
  );
  return { fetchMock, replace };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("un administrador ve el contenido", async () => {
  const { fetchMock, replace } = renderAs(200, ADMIN);

  expect(await screen.findByText("Contenido privado")).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringMatching(/\/auth\/me\/$/),
    { credentials: "include" },
  );
  expect(replace).not.toHaveBeenCalled();
});

test("un comprador ve que no tiene permiso y puede volver a la tienda", async () => {
  const { replace } = renderAs(200, { ...ADMIN, is_staff: false });

  expect(
    await screen.findByRole("heading", {
      name: "No tenés permiso para entrar acá",
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Volver a la tienda" }),
  ).toHaveAttribute("href", "/");
  expect(screen.queryByText("Contenido privado")).not.toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

test.each([401, 403])(
  "sin sesión (%i) lleva a la pantalla de ingreso",
  async (status) => {
    const { replace } = renderAs(status, { detail: "Sin credenciales" });

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
    expect(screen.queryByText("Contenido privado")).not.toBeInTheDocument();
  },
);

test("avisa mientras comprueba la sesión", () => {
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => undefined)));

  render(<AdminOnly>Contenido privado</AdminOnly>);

  expect(screen.getByRole("status")).toHaveTextContent(
    "Comprobando tu sesión…",
  );
});

test.each([
  ["el servidor falla", 500, { detail: "Error" }],
  ["la respuesta no es la esperada", 200, { id: 1 }],
])(
  "si %s avisa y deja reintentar, sin mandar a ingresar",
  async (_case, status, body) => {
    const { replace } = renderAs(status, body);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos comprobar tu sesión.",
    );
    expect(
      screen.getByRole("link", { name: "Probá de nuevo" }),
    ).toHaveAttribute("href", "/panel/productos");
    expect(replace).not.toHaveBeenCalled();
  },
);

test("si no hay conexión avisa, sin mandar a ingresar", async () => {
  const replace = vi.fn();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
  vi.stubGlobal("location", { pathname: "/panel/productos", replace });

  render(<AdminOnly>Contenido privado</AdminOnly>);

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});
