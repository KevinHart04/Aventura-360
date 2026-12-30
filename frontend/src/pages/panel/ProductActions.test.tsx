import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { ProductsPanelPage } from "./ProductsPanelPage";

const TENT = {
  id: 7,
  sku: "CAR-001",
  name: "Carpa Cumbre 2P",
  brand: "Shelter Pro",
  category: "camping",
  description: "Para dos personas",
  price: "280000.00",
  stock: 5,
  is_active: true,
};

const DISABLED_TENT = { ...TENT, is_active: false };

type Answer = () => Response | Promise<Response>;

// * Simula el servidor: la lista, el token CSRF y la respuesta a la acción
async function renderPanel(product: typeof TENT, answer: Answer) {
  const fetchMock = vi.fn((url: string, options?: RequestInit) => {
    if (options?.method === "POST") {
      return Promise.resolve(answer());
    }
    return Promise.resolve(
      url.endsWith("/auth/csrf/")
        ? Response.json({ csrfToken: "token-1" })
        : Response.json({ count: 1, results: [product] }),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  render(<ProductsPanelPage />);
  await screen.findByRole("table");
  return () => fetchMock.mock.calls.filter(([, o]) => o?.method === "POST");
}

function clickButton(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function clickInDialog(name: string) {
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name }),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("habilitar va directo y avisa que ya se ve en el catálogo", async () => {
  const posts = await renderPanel(DISABLED_TENT, () => Response.json(TENT));

  clickButton("Habilitar Carpa Cumbre 2P");

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Carpa Cumbre 2P se habilitó. Ya se ve en el catálogo.",
  );
  expect(screen.getByText("Publicado")).toBeInTheDocument();
  expect(posts()).toEqual([
    [
      expect.stringMatching(/\/catalog\/admin\/products\/7\/enable\/$/),
      {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRFToken": "token-1" },
      },
    ],
  ]);
});

test("deshabilitar pide confirmación antes de cambiar nada", async () => {
  const posts = await renderPanel(TENT, () => Response.json(DISABLED_TENT));

  clickButton("Deshabilitar Carpa Cumbre 2P");

  expect(
    screen.getByRole("dialog", { name: "¿Deshabilitar Carpa Cumbre 2P?" }),
  ).toHaveTextContent("Va a dejar de verse en la tienda.");
  expect(posts()).toEqual([]);

  clickInDialog("Deshabilitar");

  expect(await screen.findByRole("status")).toHaveTextContent(
    "Carpa Cumbre 2P se deshabilitó. Ya no se ve en el catálogo.",
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText("Deshabilitado")).toBeInTheDocument();
  expect(posts()).toEqual([
    [
      expect.stringMatching(/\/catalog\/admin\/products\/7\/disable\/$/),
      expect.anything(),
    ],
  ]);
});

test("cancelar la confirmación deja el producto como estaba", async () => {
  const posts = await renderPanel(TENT, () => Response.json(DISABLED_TENT));

  clickButton("Deshabilitar Carpa Cumbre 2P");
  clickInDialog("Cancelar");

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText("Publicado")).toBeInTheDocument();
  expect(posts()).toEqual([]);
});

test("mientras guarda, otro clic no repite el pedido", async () => {
  let finish: (response: Response) => void = () => undefined;
  const pending = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const posts = await renderPanel(DISABLED_TENT, () => pending);

  clickButton("Habilitar Carpa Cumbre 2P");
  clickButton("Habilitando… Carpa Cumbre 2P");

  await waitFor(() => {
    expect(posts()).toHaveLength(1);
  });
  finish(Response.json(TENT));
  expect(await screen.findByRole("status")).toBeInTheDocument();
  expect(posts()).toHaveLength(1);
});

const PRICE_ERROR = "No se puede habilitar con precio 0.";

test.each<[string, Answer, string]>([
  [
    "el servidor explica el motivo",
    () => Response.json({ price: [PRICE_ERROR] }, { status: 400 }),
    `No pudimos habilitar Carpa Cumbre 2P. ${PRICE_ERROR}`,
  ],
  [
    "venció la sesión",
    () => Response.json({ detail: "Sin credenciales" }, { status: 403 }),
    "No pudimos habilitar Carpa Cumbre 2P. Recargá la página para comprobar tu sesión.",
  ],
  [
    "el servidor falla",
    () => new Response("Error", { status: 500 }),
    "No pudimos habilitar Carpa Cumbre 2P. Probá de nuevo.",
  ],
  [
    "no hay conexión",
    () => Promise.reject(new Error("network")),
    "No pudimos habilitar Carpa Cumbre 2P. Probá de nuevo.",
  ],
])("si %s avisa y no cambia el producto", async (_case, answer, message) => {
  await renderPanel(DISABLED_TENT, answer);

  clickButton("Habilitar Carpa Cumbre 2P");

  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.getByText("Deshabilitado")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Habilitar Carpa Cumbre 2P" }),
  ).toHaveTextContent("Habilitar");
});

test("si falla al deshabilitar, el aviso lo dice", async () => {
  await renderPanel(TENT, () => new Response("Error", { status: 500 }));

  clickButton("Deshabilitar Carpa Cumbre 2P");
  clickInDialog("Deshabilitar");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No pudimos deshabilitar Carpa Cumbre 2P. Probá de nuevo.",
  );
  expect(screen.getByText("Publicado")).toBeInTheDocument();
});
