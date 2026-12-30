import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { LoginPage } from "./LoginPage";

const CSRF_RESPONSE = {
  ok: true,
  json: () => Promise.resolve({ csrfToken: "tok" }),
};

const ME_RESPONSE = {
  ok: false,
  status: 401,
  json: () => Promise.resolve({ detail: "Not authenticated" }),
};

function jsonResponse(ok: boolean, body: unknown) {
  return { ok, json: () => Promise.resolve(body) };
}

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText("Correo electrónico"), {
    target: { value: "ana@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Contraseña"), {
    target: { value: "montaña-segura-2026" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("muestra el formulario con los campos de email y contraseña", () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(ME_RESPONSE);
  vi.stubGlobal("fetch", fetchMock);
  render(<LoginPage />);

  expect(
    screen.getByRole("heading", { name: "Iniciá sesión." }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Correo electrónico")).toBeRequired();
  expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute(
    "type",
    "email",
  );
  expect(screen.getByLabelText("Contraseña")).toHaveAttribute(
    "type",
    "password",
  );
});

test("tiene los enlaces para volver al inicio y para registrarse", () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(ME_RESPONSE);
  vi.stubGlobal("fetch", fetchMock);
  render(<LoginPage />);

  expect(
    screen.getByRole("link", { name: "Volver al inicio" }),
  ).toHaveAttribute("href", "/");
  expect(screen.getByRole("link", { name: "Creá una acá" })).toHaveAttribute(
    "href",
    "/registro",
  );
});

test("envía los datos con el token CSRF y redirige al inicio tras login", async () => {
  const replaceMock = vi.fn();
  const originalLocation = window.location;
  vi.stubGlobal(
    "window",
    Object.assign({}, window, {
      location: Object.assign({}, originalLocation, { replace: replaceMock }),
    }),
  );

  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(ME_RESPONSE)
    .mockResolvedValueOnce(CSRF_RESPONSE)
    .mockResolvedValueOnce(jsonResponse(true, {}));
  vi.stubGlobal("fetch", fetchMock);
  render(<LoginPage />);

  fillAndSubmit();

  await vi.waitFor(() => {
    expect(replaceMock).toHaveBeenCalledWith("/");
  });

  expect(fetchMock).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/auth\/login\/$/),
    expect.objectContaining({
      method: "POST",
      credentials: "include",
      headers: expect.objectContaining({ "X-CSRFToken": "tok" }) as unknown,
      body: JSON.stringify({
        email: "ana@example.com",
        password: "montaña-segura-2026",
      }),
    }),
  );
});

test("muestra el error de credenciales inválidas que devuelve el backend", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(ME_RESPONSE)
    .mockResolvedValueOnce(CSRF_RESPONSE)
    .mockResolvedValueOnce(
      jsonResponse(false, { non_field_errors: ["Credenciales inválidas."] }),
    );
  vi.stubGlobal("fetch", fetchMock);
  render(<LoginPage />);

  fillAndSubmit();

  expect(
    await screen.findByText("Credenciales inválidas."),
  ).toBeInTheDocument();
});

test("muestra el error de campo específico y marca el input como inválido", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(ME_RESPONSE)
    .mockResolvedValueOnce(CSRF_RESPONSE)
    .mockResolvedValueOnce(
      jsonResponse(false, { email: ["Ingresá un correo válido."] }),
    );
  vi.stubGlobal("fetch", fetchMock);
  render(<LoginPage />);

  fillAndSubmit();

  expect(
    await screen.findByText("Ingresá un correo válido."),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  expect(screen.getByLabelText("Contraseña")).toHaveAttribute(
    "aria-invalid",
    "false",
  );
});

test("avisa cuando no se puede conectar con el servidor", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(ME_RESPONSE)
    .mockRejectedValueOnce(new Error("network"));
  vi.stubGlobal("fetch", fetchMock);
  render(<LoginPage />);

  fillAndSubmit();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No pudimos conectar con el servidor",
  );
});

test("deshabilita el botón mientras se envía", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(ME_RESPONSE)
    .mockReturnValueOnce(new Promise(() => undefined));
  vi.stubGlobal("fetch", fetchMock);
  render(<LoginPage />);

  fillAndSubmit();

  expect(
    await screen.findByRole("button", { name: "Iniciando sesión…" }),
  ).toBeDisabled();
});
