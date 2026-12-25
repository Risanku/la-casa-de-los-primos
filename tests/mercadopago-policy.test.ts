import assert from "node:assert/strict";
import { test } from "node:test";
import { createHmac } from "node:crypto";
import { cents, checkoutUrl, createdOrderUrl, paymentDecision, shouldApplyRemoteUpdate, validSignature, type RemoteOrder } from "../apps/api/src/mercadopago-policy.ts";

const remote: RemoteOrder = {
  id: "ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9", external_reference: "local123",
  type: "online", currency: "UYU", country_code: "URY", user_id: "1234",
  total_amount: "1130.00", total_paid_amount: "1130.00", status: "processed",
  status_detail: "accredited", last_updated_date: "2026-12-24T20:00:00.000Z"
};
const expected = { id: "local123", total: 113000, seller: "1234", remoteId: remote.id };
test("only accredited full payment is paid", () => {
  assert.equal(paymentDecision(remote, expected), "PAID");
  assert.equal(paymentDecision({ ...remote, total_paid_amount: "1129.99" }, expected), "REVIEW");
  assert.equal(paymentDecision({ ...remote, status_detail: "partially_refunded" }, expected), "REVIEW");
});
test("reject different currency, seller, order, amount and remote id", () => {
  for (const change of [{currency:"USD"}, {country_code:"ARG"}, {user_id:"1235"}, {external_reference:"other"}, {total_amount:"1"}, {id:"ORD123456789"}, {last_updated_date:"invalid"}]) {
    assert.equal(paymentDecision({...remote, ...change}, expected), "INVALID");
  }
});
test("release stock only on confirmed terminal unpaid state", () => {
  for (const status of ["canceled", "expired"]) {
    assert.equal(paymentDecision({...remote, status, status_detail: status, total_paid_amount:"0.00"}, expected), "CANCELLED");
    assert.equal(paymentDecision({...remote, status}, expected), "REVIEW");
  }
  for (const status of ["refunded", "charged_back", "failed"]) assert.equal(paymentDecision({...remote, status, total_paid_amount:"0.00"}, expected), "REVIEW");
  assert.equal(paymentDecision({...remote, status:"processing"}, expected), "PENDING");
});
test("strict amount conversion", () => {
  assert.equal(cents("0.01"), 1);
  assert.equal(cents("1130"), 113000);
  for (const value of [null, 1, "1e3", "-1", "1.001", "NaN", " 1"]) assert.equal(cents(value), null);
});
test("only HTTPS checkout hosted in Uruguay", () => {
  assert.ok(checkoutUrl("https://www.mercadopago.com.uy/checkout/v1/redirect?order_id=x"));
  for (const url of ["http://www.mercadopago.com.uy/checkout/x","https://www.mercadopago.com.uy.evil.test/checkout/x","https://x@www.mercadopago.com.uy/checkout/x","https://www.mercadopago.com.uy:8443/checkout/x","https://www.mercadopago.com.uy/other"]) assert.equal(checkoutUrl(url), null);
});
test("HMAC signature accepts authentic notification only", () => {
  const request = "some-request";
  const ts = "1798142400000";
  const secret = "unit-test-secret";
  const hmac = createHmac("sha256", secret).update(`id:${remote.id.toLowerCase()};request-id:${request};ts:${ts};`).digest("hex");
  const signature = `ts=${ts},v1=${hmac}`;
  assert.ok(validSignature(remote.id, request, signature, secret));
  assert.ok(!validSignature(remote.id, "other", signature, secret));
  assert.ok(!validSignature(remote.id, request, signature, "wrong"));
  assert.ok(!validSignature(remote.id, request, signature + ",ts=" + ts, secret));
  assert.ok(!validSignature("ORD123456789", request, signature, secret));
});

test("sandbox created order omits both optional fields without proving payment", () => {
  const created = { ...remote, status: "created", status_detail: undefined, total_paid_amount: undefined };
  assert.equal(paymentDecision(created, expected), "PENDING");
  assert.equal(paymentDecision({ ...created, total_paid_amount: "0.00" }, expected), "PENDING");
  assert.equal(paymentDecision({ ...created, total_paid_amount: "1.00" }, expected), "REVIEW");
  assert.equal(paymentDecision({ ...created, status: "processed", status_detail: "accredited" }, expected), "REVIEW");
  assert.equal(paymentDecision({ ...created, status: "canceled" }, expected), "REVIEW");
  assert.equal(paymentDecision({ ...created, status_detail: "accredited" }, expected), "REVIEW");
});
test("recover existing order URL when GET omits checkout_url", () => {
  const created = { ...remote, status: "created" };
  assert.equal(createdOrderUrl(created), "https://www.mercadopago.com.uy/checkout/v1/redirect?order_id=" + created.id);
  assert.equal(createdOrderUrl({ ...created, checkout_url: "https://evil.test/checkout/x" }), null);
  assert.equal(createdOrderUrl({ ...created, status: "processed" }), null);
});
test("same timestamp repairs only pending order misclassified as REVIEW", () => {
  const at = new Date(remote.last_updated_date);
  const older = new Date(at.getTime() - 1);
  assert.equal(shouldApplyRemoteUpdate(at, at, "PENDING_PAYMENT", "REVIEW", "created", "PENDING"), true);
  assert.equal(shouldApplyRemoteUpdate(at, older, "PENDING_PAYMENT", "REVIEW", "created", "PENDING"), false);
  assert.equal(shouldApplyRemoteUpdate(at, at, "PAID", "REVIEW", "created", "PENDING"), false);
  assert.equal(shouldApplyRemoteUpdate(at, at, "PENDING_PAYMENT", "created", "created", "PENDING"), false);
  assert.equal(shouldApplyRemoteUpdate(at, at, "PENDING_PAYMENT", "REVIEW", "processed", "PAID"), false);
});

test("verified sandbox cancellation may omit total_paid_amount when there are no transactions", () => {
  const canceled = { ...remote, status: "canceled", status_detail: "canceled", total_paid_amount: undefined };
  assert.equal(paymentDecision(canceled, expected), "CANCELLED");
  assert.equal(paymentDecision({ ...canceled, transactions: { payments: [] } }, expected), "CANCELLED");
  assert.equal(paymentDecision({ ...canceled, transactions: {} }, expected), "CANCELLED");
  assert.equal(paymentDecision({ ...canceled, status_detail: undefined }, expected), "REVIEW");
  assert.equal(paymentDecision({ ...canceled, total_paid_amount: "0.01" }, expected), "REVIEW");
  for (const transactions of [null, [], { payments: [{ status: "processed", paid_amount: "1.00" }] }, { refunds: [{}] }, { chargebacks: [{}] }]) {
    assert.equal(paymentDecision({ ...canceled, transactions }, expected), "REVIEW");
    assert.equal(paymentDecision({ ...canceled, total_paid_amount: "0.00", transactions }, expected), "REVIEW");
  }
  assert.equal(paymentDecision({ ...canceled, status: "expired", status_detail: "expired" }, expected), "CANCELLED");
});
test("repair already observed terminal cancellation only while the local reservation is pending", () => {
  const at = new Date(remote.last_updated_date);
  assert.equal(shouldApplyRemoteUpdate(at, at, "PENDING_PAYMENT", "REVIEW", "canceled", "CANCELLED"), true);
  assert.equal(shouldApplyRemoteUpdate(at, at, "CANCELLED", "canceled", "canceled", "CANCELLED"), false);
  assert.equal(shouldApplyRemoteUpdate(at, at, "PAID", "REVIEW", "canceled", "CANCELLED"), false);
  assert.equal(shouldApplyRemoteUpdate(at, new Date(at.getTime() - 1), "PENDING_PAYMENT", "REVIEW", "canceled", "CANCELLED"), false);
});

test("canceled order with terminal canceled_transaction and no paid or captured amount releases stock", () => {
  const canceled = { ...remote, status: "canceled", status_detail: "canceled", total_paid_amount: undefined };
  const payment = { status: "canceled", status_detail: "canceled_transaction" };
  const withPayment = (p: object) => ({ ...canceled, transactions: { payments: [p], refunds: [], chargebacks: [] } });
  assert.equal(paymentDecision(withPayment(payment), expected), "CANCELLED");
  assert.equal(paymentDecision(withPayment({ ...payment, paid_amount: "0.00", confirmed_amount: "0" }), expected), "CANCELLED");
  for (const change of [{status:"processing"}, {status:"processed"}, {status_detail:"accredited"}, {paid_amount:"0.01"}, {confirmed_amount:"0.01"}, {paid_amount:null}, {confirmed_amount:"unknown"}]) {
    assert.equal(paymentDecision(withPayment({ ...payment, ...change }), expected), "REVIEW");
  }
  assert.equal(paymentDecision({ ...withPayment(payment), status: "action_required" }, expected), "PENDING");
  assert.equal(paymentDecision({ ...withPayment(payment), total_paid_amount: "0.01" }, expected), "REVIEW");
  assert.equal(paymentDecision({ ...canceled, transactions: { payments: [payment, { status: "processed" }] } }, expected), "REVIEW");
  assert.equal(paymentDecision({ ...canceled, transactions: { payments: [payment], refunds: [{}] } }, expected), "REVIEW");
});
