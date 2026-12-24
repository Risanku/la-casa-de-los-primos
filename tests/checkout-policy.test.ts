import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aggregateCheckoutItems, normalizeCheckoutPhone, CheckoutPolicyError,
  MAX_UNITS_PER_ORDER, MAX_UNITS_PER_VARIANT, CHECKOUT_REQUEST_LIMIT, CHECKOUT_WINDOW_MS
} from "../apps/api/src/checkout-policy.ts";

const item = (productId: string, quantity: number) => ({ productId, quantity });

test("límite exacto: diez unidades, cinco por variante", () => {
  assert.equal(MAX_UNITS_PER_ORDER, 10);
  assert.equal(MAX_UNITS_PER_VARIANT, 5);
  assert.deepEqual([...aggregateCheckoutItems([item("a", 5), item("b", 5)])], [["a", 5], ["b", 5]]);
});
test("agrupa variantes repetidas", () => {
  assert.deepEqual([...aggregateCheckoutItems([item("a", 2), item("a", 3)])], [["a", 5]]);
  assert.throws(() => aggregateCheckoutItems([item("a", 3), item("a", 3)]), /5 unidades/);
});
test("rechaza excedentes por variante y por carrito", () => {
  assert.throws(() => aggregateCheckoutItems([item("a", 6)]), /5 unidades/);
  assert.throws(() => aggregateCheckoutItems([item("a", 5), item("b", 5), item("c", 1)]), /10 unidades/);
  assert.throws(() => aggregateCheckoutItems(Array.from({ length: 11 }, (_, i) => item(String(i), 1))), /10 unidades/);
});
test("rechaza entradas incorrectas y cantidades manipuladas", () => {
  for (const bad of [null, {}, [], [null], [item("", 1)], [item("a", 0)], [item("a", -1)], [item("a", 1.5)], [item("a", Infinity)], [{ productId: "a", quantity: "1" }]]) {
    assert.throws(() => aggregateCheckoutItems(bad), CheckoutPolicyError);
  }
});
test("normaliza variantes de un teléfono uruguayo", () => {
  for (const phone of ["091 234 567", "91 234 567", "+598 91 234 567", "00598-91-234-567", "59891234567"]) {
    assert.equal(normalizeCheckoutPhone(phone), "59891234567");
  }
  assert.equal(normalizeCheckoutPhone("+54 911 1234 5678"), "5491112345678");
});
test("rechaza teléfonos inválidos", () => {
  for (const phone of ["abc", "123", "1234567890123456", "00000000", "09a123456"]) {
    assert.throws(() => normalizeCheckoutPhone(phone), CheckoutPolicyError);
  }
});
test("límite de intentos de confirmación", () => {
  assert.equal(CHECKOUT_WINDOW_MS, 900_000);
  assert.equal(CHECKOUT_REQUEST_LIMIT, 5);
});
