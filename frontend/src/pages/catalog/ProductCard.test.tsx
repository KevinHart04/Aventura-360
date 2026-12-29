import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import type { Product } from "../../api/catalog";
import { ProductCard } from "./ProductCard";

const PRODUCT: Product = {
  id: 1,
  name: "Carpa Cumbre 2P",
  brand: "Shelter Pro",
  price: "280000.00",
  availability: "in_stock",
};

afterEach(cleanup);

test("muestra la imagen, el nombre, la marca y el precio", () => {
  const { container } = render(<ProductCard product={PRODUCT} />);

  expect(
    screen.getByRole("heading", { name: "Carpa Cumbre 2P" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Shelter Pro")).toBeInTheDocument();
  expect(screen.getByText("$ 280.000")).toBeInTheDocument();
  expect(container.querySelector("img")).toHaveAttribute("src");
});

test("muestra los centavos solo cuando el precio los tiene", () => {
  render(<ProductCard product={{ ...PRODUCT, price: "1500.50" }} />);

  expect(screen.getByText("$ 1.500,50")).toBeInTheDocument();
});

test("sin detalles de destacado no muestra distintivo ni favoritos", () => {
  render(<ProductCard product={PRODUCT} />);

  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(screen.queryByText("Nuevo")).not.toBeInTheDocument();
});

test("avisa cuando queda una sola unidad", () => {
  render(<ProductCard product={{ ...PRODUCT, availability: "last_unit" }} />);

  expect(screen.getByRole("article")).toHaveTextContent("Queda 1");
});

test("avisa cuando el producto está agotado y lo sigue mostrando", () => {
  render(
    <ProductCard product={{ ...PRODUCT, availability: "out_of_stock" }} />,
  );

  expect(screen.getByRole("article")).toHaveTextContent("Sin stock");
  expect(
    screen.getByRole("heading", { name: "Carpa Cumbre 2P" }),
  ).toBeInTheDocument();
  expect(screen.getByText("$ 280.000")).toBeInTheDocument();
});

test("con stock normal muestra solo los datos del producto", () => {
  render(<ProductCard product={PRODUCT} />);

  expect(screen.getByRole("article").textContent).toBe(
    "Shelter ProCarpa Cumbre 2P$\u00a0280.000",
  );
});
