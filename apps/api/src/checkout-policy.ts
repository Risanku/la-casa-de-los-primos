export const MAX_UNITS_PER_ORDER = 10;
export const MAX_UNITS_PER_VARIANT = 5;
export const CHECKOUT_WINDOW_MS = 15 * 60_000;
export const CHECKOUT_REQUEST_LIMIT = 5;

export class CheckoutPolicyError extends Error {}

// Valida y agrupa antes de consultar la base. Repetir el mismo ID
// en varias líneas no permite eludir el límite por variante.
export function aggregateCheckoutItems(items: unknown): Map<string, number> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new CheckoutPolicyError("El carrito no es válido.");
  }
  if (items.length > MAX_UNITS_PER_ORDER) {
    throw new CheckoutPolicyError("El pedido admite hasta 10 unidades. Para mayores cantidades, consultá por WhatsApp.");
  }

  const quantities = new Map<string, number>();
  let total = 0;
  for (const item of items) {
    if (!item || typeof item !== "object" ||
        typeof item.productId !== "string" || !item.productId.trim() ||
        item.productId.length > 100 ||
        typeof item.quantity !== "number" || !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1) {
      throw new CheckoutPolicyError("Producto o cantidad no válida.");
    }

    const quantity = (quantities.get(item.productId) || 0) + item.quantity;
    if (quantity > MAX_UNITS_PER_VARIANT) {
      throw new CheckoutPolicyError("Podés pedir hasta 5 unidades de una misma variante. Para mayores cantidades, consultá por WhatsApp.");
    }
    total += item.quantity;
    if (total > MAX_UNITS_PER_ORDER) {
      throw new CheckoutPolicyError("El pedido admite hasta 10 unidades. Para mayores cantidades, consultá por WhatsApp.");
    }
    quantities.set(item.productId, quantity);
  }
  return quantities;
}

// Teléfonos locales de Uruguay e internacionales con código de país.
export function normalizeCheckoutPhone(value: string): string {
  if (!/^\+?[\d().\s-]+$/.test(value)) {
    throw new CheckoutPolicyError("Ingresá un número de teléfono válido.");
  }
  let digits = value.replace(/\D/g, "");
  if (/^00/.test(digits)) {
    digits = digits.slice(2);
  } else if (/^0\d{8}$/.test(digits)) {
    digits = "598" + digits.slice(1);
  } else if (/^[1-9]\d{7}$/.test(digits) && !value.startsWith("+")) {
    digits = "598" + digits;
  }
  if (!/^[1-9]\d{6,14}$/.test(digits)) {
    throw new CheckoutPolicyError("Ingresá un número de teléfono válido.");
  }
  return digits;
}
