import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { LoginPage } from "./LoginPage";

const CSRF_RESPONSE = {
  ok: true,
  json: () => Promise.resolve({ csrfToken: "tok" }),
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
  render(<LoginPage />);

  expect(
    screen.getByRole("link", { name: "Volver al inicio" }),
  ).toHaveAttribute("href", "/");
  expect(screen.getByRole("link", { name: "Creá una acá" })).toHaveAttribute(
    "href",
    "/registro",
  );
});

test("envía los datos con el token CSRF y redirige al inicio al iniciar sesión", async () => {
  const assign = vi.fn();
  vi.stubGlobal("location", { assign });
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(CSRF_RESPONSE)
    .mockResolvedValueOnce(jsonResponse(true, {}));
  vi.stubGlobal("fetch", fetchMock);
  render(<LoginPage />);

  fillAndSubmit();

  await vi.waitFor(() => {
    expect(assign).toHaveBeenCalledTimes(1);
  });
  expect(assign).toHaveBeenCalledWith("/");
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
  const assign = vi.fn();
  vi.stubGlobal("location", { assign });
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(CSRF_RESPONSE)
      .mockResolvedValueOnce(
        jsonResponse(false, { non_field_errors: ["Credenciales inválidas."] }),
      ),
  );
  render(<LoginPage />);

  fillAndSubmit();

  expect(
    await screen.findByText("Credenciales inválidas."),
  ).toBeInTheDocument();
  expect(assign).not.toHaveBeenCalled();
});

test("muestra el error de campo específico y marca el input como inválido", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(CSRF_RESPONSE)
      .mockResolvedValueOnce(
        jsonResponse(false, { email: ["Ingresá un correo válido."] }),
      ),
  );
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
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
  render(<LoginPage />);

  fillAndSubmit();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No pudimos conectar con el servidor",
  );
});

test("deshabilita el botón mientras se envía", async () => {
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => undefined)));
  render(<LoginPage />);

  fillAndSubmit();

  expect(
    await screen.findByRole("button", { name: "Iniciando sesión…" }),
  ).toBeDisabled();
});
