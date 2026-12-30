const PRICE_FORMAT = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  trailingZeroDisplay: "stripIfInteger",
});

export function formatPrice(price: string): string {
  return PRICE_FORMAT.format(Number(price));
}
