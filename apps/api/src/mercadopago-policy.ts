import { createHmac, timingSafeEqual } from "node:crypto";

export function validRemoteId(value: unknown): value is string {
  return typeof value === "string" && /^ORD[A-Z0-9]{8,80}$/i.test(value);
}

export function validSignature(id: string, request: unknown, signature: unknown, secret: string): boolean {
  if (!validRemoteId(id) || typeof request !== "string" || !/^[\w-]{1,128}$/.test(request) ||
      typeof signature !== "string" || signature.length > 256 || !secret) return false;
  const parts = signature.split(",").map(part => part.trim());
  const ts = parts.filter(part => part.startsWith("ts="));
  const v1 = parts.filter(part => part.startsWith("v1="));
  if (parts.length !== 2 || ts.length !== 1 || v1.length !== 1 ||
      !/^ts=\d{10,13}$/.test(ts[0]) || !/^v1=[a-fA-F0-9]{64}$/.test(v1[0])) return false;
  // Older legitimate retries are allowed: always re-fetch authoritative state and apply monotonically.
  const manifest = `id:${id.toLowerCase()};request-id:${request};ts:${ts[0].slice(3)};`;
  const digest = createHmac("sha256", secret).update(manifest).digest();
  return timingSafeEqual(digest, Buffer.from(v1[0].slice(3), "hex"));
}

export function cents(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{1,12}(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(result) ? result : null;
}

export function checkoutUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && url.hostname === "www.mercadopago.com.uy" &&
        !url.port && !url.username && !url.password && url.pathname.startsWith("/checkout/")) return url.href;
  } catch { /* invalid URL */ }
  return null;
}

export type RemoteOrder = {
  id: string;
  external_reference: string;
  type: string;
  currency: string;
  country_code: string;
  user_id: string | number;
  total_amount: string;
  total_paid_amount?: string;
  status: string;
  status_detail?: string;
  last_updated_date: string;
  checkout_url?: string;
  transactions?: unknown;
};

function onlyUnpaidCanceledTransactions(value: unknown): boolean {
  if (value === undefined) return true;
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  // On a canceled order the API may retain canceled payment attempts, e.g. a
  // rejected card. Accept only terminal canceled_transaction records with no
  // reported paid or captured amount. Refunds, chargebacks, active or unknown
  // transactions always require reconciliation.
  return Object.entries(value).every(([kind, records]) => {
    if (!Array.isArray(records)) return false;
    if (kind !== "payments") return records.length === 0;
    return records.every(payment => {
      if (!payment || typeof payment !== "object" || Array.isArray(payment)) return false;
      const zeroOrMissing = (amount: unknown) => amount === undefined || cents(amount) === 0;
      return payment.status === "canceled" && payment.status_detail === "canceled_transaction" &&
        zeroOrMissing(payment.paid_amount) && zeroOrMissing(payment.confirmed_amount);
    });
  });
}

export function paymentDecision(remote: RemoteOrder, expected: { id: string; total: number; seller: string; remoteId?: string | null }) {
  if (!remote || !validRemoteId(remote.id) || (expected.remoteId && remote.id !== expected.remoteId) ||
      remote.external_reference !== expected.id || remote.type !== "online" ||
      remote.currency !== "UYU" || remote.country_code !== "URY" || String(remote.user_id) !== expected.seller ||
      cents(remote.total_amount) !== expected.total || expected.total <= 0 ||
      !Number.isFinite(Date.parse(remote.last_updated_date))) return "INVALID";
  if (remote.status === "processed" && remote.status_detail === "accredited" &&
      cents(remote.total_paid_amount) === expected.total) return "PAID";
  // Release only after an authoritative terminal unpaid state. A rejected but retryable
  // order, partial payment, refund or chargeback needs reconciliation, not restocking.
  if (["canceled", "expired"].includes(remote.status) && onlyUnpaidCanceledTransactions(remote.transactions)) {
    const terminalDetail = remote.status_detail === "canceled" ||
      (remote.status === "expired" && remote.status_detail === "expired");
    if ((terminalDetail && remote.total_paid_amount === undefined) ||
        ((terminalDetail || remote.status_detail === undefined) && cents(remote.total_paid_amount) === 0)) return "CANCELLED";
  }
  // Orders API sandbox omits total_paid_amount/status_detail for a newly created order.
  // Missing amount on a created order only permits opening the unpaid checkout.
  if (remote.status === "created") return (remote.total_paid_amount === undefined || cents(remote.total_paid_amount) === 0) &&
    (remote.status_detail === undefined || remote.status_detail === "created") ? "PENDING" : "REVIEW";
  if (["processing", "action_required"].includes(remote.status)) return "PENDING";
  return "REVIEW";
}

/** Obtain a redirect for an independently verified created order. GET may omit checkout_url. */
export function createdOrderUrl(remote: RemoteOrder): string | null {
  if (remote.status !== "created" || !validRemoteId(remote.id)) return null;
  if (remote.checkout_url !== undefined) return checkoutUrl(remote.checkout_url);
  // Canonical Uruguay Checkout Pro Orders redirect, for the verified existing order only.
  return checkoutUrl("https://www.mercadopago.com.uy/checkout/v1/redirect?order_id=" + encodeURIComponent(remote.id));
}

/** Keep monotonically observed updates; repair only a previously misclassified pending or terminal-unpaid order. */
export function shouldApplyRemoteUpdate(previous: Date | null, incoming: Date, localStatus: string,
  localProviderStatus: string | null, remoteStatus: string, decision: ReturnType<typeof paymentDecision>): boolean {
  if (!previous || incoming.getTime() > previous.getTime()) return true;
  return incoming.getTime() === previous.getTime() && localStatus === "PENDING_PAYMENT" &&
    localProviderStatus === "REVIEW" && ((remoteStatus === "created" && decision === "PENDING") ||
      (["canceled", "expired"].includes(remoteStatus) && decision === "CANCELLED"));
}
