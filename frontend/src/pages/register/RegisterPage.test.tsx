import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { RegisterPage } from "./RegisterPage";

const CSRF_RESPONSE = {
  ok: true,
  json: () => Promise.resolve({ csrfToken: "tok" }),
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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("muestra el formulario con todos los campos del diseño", () => {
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
  render(<RegisterPage />);

  expect(
    screen.getByRole("link", { name: "Volver al inicio" }),
  ).toHaveAttribute("href", "/");
  expect(
    screen.getByRole("link", { name: "Iniciá sesión acá" }),
  ).toHaveAttribute("href", "/login");
});

test("envía los datos con el token CSRF y confirma el registro", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(CSRF_RESPONSE)
    .mockResolvedValueOnce(jsonResponse(true, { id: 1 }));
  vi.stubGlobal("fetch", fetchMock);
  render(<RegisterPage />);

  fillAndSubmit();

  expect(await screen.findByRole("status")).toHaveTextContent(
    "Tu cuenta fue creada",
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

test("muestra la confirmación y redirige al inicio después de 2 segundos", async () => {
  vi.useFakeTimers();
  const assign = vi.fn();
  vi.stubGlobal("location", { assign });
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(CSRF_RESPONSE)
      .mockResolvedValueOnce(jsonResponse(true, { id: 1 })),
  );
  render(<RegisterPage />);

  fillAndSubmit();
  await act(async () => {
    await Promise.resolve();
  });

  expect(screen.getByRole("status")).toHaveTextContent("Tu cuenta fue creada");
  expect(assign).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(1999);
  });
  expect(assign).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(assign).toHaveBeenCalledTimes(1);
  expect(assign).toHaveBeenCalledWith("/");
});

test("muestra los errores de cada campo que devuelve el backend", async () => {
  const assign = vi.fn();
  vi.stubGlobal("location", { assign });
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(CSRF_RESPONSE)
      .mockResolvedValueOnce(
        jsonResponse(false, {
          email: ["Ya existe una cuenta con este correo."],
        }),
      ),
  );
  render(<RegisterPage />);

  fillAndSubmit();

  expect(
    await screen.findByText("Ya existe una cuenta con este correo."),
  ).toBeInTheDocument();
  expect(assign).not.toHaveBeenCalled();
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
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
  render(<RegisterPage />);

  fillAndSubmit();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No pudimos conectar con el servidor",
  );
});

test("deshabilita el botón mientras se envía", async () => {
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => undefined)));
  render(<RegisterPage />);

  fillAndSubmit();

  expect(
    await screen.findByRole("button", { name: "Creando cuenta…" }),
  ).toBeDisabled();
});
