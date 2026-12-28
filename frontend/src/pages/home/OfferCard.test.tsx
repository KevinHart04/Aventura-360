import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import type { Offer } from "./OfferCard";
import { OfferCard } from "./OfferCard";

const OFFER: Offer = {
  name: "Olight Seeker 2 Pro",
  category: "Accesorios",
  oldPrice: "$ 210.000",
  price: "$189.000",
  discount: "10% off",
  availability: "in_stock",
};

afterEach(cleanup);

test.each([
  ["last_unit", "Queda 1"],
  ["out_of_stock", "Sin stock"],
] as const)(
  "una oferta con %s avisa sin perder el descuento",
  (availability, notice) => {
    render(<OfferCard offer={{ ...OFFER, availability }} />);

    const card = screen.getByRole("article");
    expect(card).toHaveTextContent(notice);
    expect(card).toHaveTextContent("Oferta");
    expect(card).toHaveTextContent("10% off");
    expect(card).toHaveTextContent("Ahora $189.000");
  },
);

test("una oferta con stock normal no avisa nada", () => {
  render(<OfferCard offer={OFFER} />);

  expect(screen.getByRole("article")).not.toHaveTextContent(
    /Queda|stock|unidad/i,
  );
});
