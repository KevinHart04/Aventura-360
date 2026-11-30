import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { RegisterPage } from "./RegisterPage";

afterEach(() => {
  cleanup();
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
