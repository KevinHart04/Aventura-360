import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { RegisterPage } from "./RegisterPage";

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
  fireEvent.change(screen.getByLabelText("Nombre"), {
    target: { value: "Ana" },
  });
  fireEvent.change(screen.getByLabelText("Apellido"), {
    target: { value: "Gómez" },
  });
  fireEvent.change(screen.getByLabelText("Correo electrónico"), {
    target: { value: "ana@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Contraseña"), {
    target: { value: "montaña-segura-2026" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("muestra el formulario con todos los campos del diseño", () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(ME_RESPONSE);
  vi.stubGlobal("fetch", fetchMock);
  render(<RegisterPage />);

  expect(
    screen.getByRole("heading", { name: "Unite a la aventura." }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Nombre")).toBeRequired();
  expect(screen.getByLabelText("Apellido")).toBeRequired();
  expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute(
    "type",
    "email",
  );
  expect(screen.getByLabelText("Contraseña")).toHaveAttribute(
    "type",
    "password",
  );
});

test("tiene los enlaces para volver al inicio y para iniciar sesión", () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(ME_RESPONSE);
  vi.stubGlobal("fetch", fetchMock);
  render(<RegisterPage />);

  expect(
    screen.getByRole("link", { name: "Volver al inicio" }),
  ).toHaveAttribute("href", "/");
  expect(
    screen.getByRole("link", { name: "Iniciá sesión acá" }),
  ).toHaveAttribute("href", "/login");
});

test("envía los datos con el token CSRF y redirige al inicio tras registro", async () => {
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
    .mockResolvedValueOnce(jsonResponse(true, { id: 1 }));
  vi.stubGlobal("fetch", fetchMock);
  render(<RegisterPage />);

  fillAndSubmit();

  // Wait for the 2 second delay before redirect
  await vi.waitFor(
    () => {
      expect(replaceMock).toHaveBeenCalledWith("/");
    },
    { timeout: 3000 },
  );

  expect(fetchMock).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/auth\/register\/$/),
    expect.objectContaining({
      method: "POST",
      credentials: "include",
      headers: expect.objectContaining({ "X-CSRFToken": "tok" }) as unknown,
      body: JSON.stringify({
        first_name: "Ana",
        last_name: "Gómez",
        email: "ana@example.com",
        password: "montaña-segura-2026",
      }),
    }),
  );
});

test("muestra los errores de cada campo que devuelve el backend", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(ME_RESPONSE)
    .mockResolvedValueOnce(CSRF_RESPONSE)
    .mockResolvedValueOnce(
      jsonResponse(false, {
        email: ["Ya existe una cuenta con este correo."],
      }),
    );
  vi.stubGlobal("fetch", fetchMock);
  render(<RegisterPage />);

  fillAndSubmit();

  expect(
    await screen.findByText("Ya existe una cuenta con este correo."),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  expect(screen.getByLabelText("Nombre")).toHaveAttribute(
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
  render(<RegisterPage />);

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
  render(<RegisterPage />);

  fillAndSubmit();

  expect(
    await screen.findByRole("button", { name: "Creando cuenta…" }),
  ).toBeDisabled();
});
