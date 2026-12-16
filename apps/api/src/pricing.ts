export const MARKUP_PERCENT = 13;
export const TRANSFER_DISCOUNT = 10;

export function publicPriceCents(base: number): number {
  const cents = Math.round(base * 100);
  return Math.round(cents * 113 / 100);
}

export function discountCents(
  subtotal: number,
  method: "MERCADOPAGO" | "TRANSFER"
): number {
  return method === "TRANSFER"
    ? Math.round(subtotal * 10 / 100)
    : 0;
}

export function fromCents(value: number): number {
  return value / 100;
}
