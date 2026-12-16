// Los precios almacenados actualmente son precios base.

export const MARKUP_PERCENT = 13;
export const TRANSFER_DISCOUNT = 10;

export function publicPrice(base: number | string): number {
  const cents = Math.round(Number(base) * 100);
  return Math.round(cents * 113 / 100) / 100;
}

export function transferDiscount(total: number): number {
  return Math.round(Math.round(total * 100) * 10 / 100) / 100;
}

export function transferPrice(total: number): number {
  return (
    Math.round(total * 100) -
    Math.round(transferDiscount(total) * 100)
  ) / 100;
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: "UYU",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}
