import { Injectable, Logger, OnModuleInit, OnModuleDestroy, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "./prisma.service";
import { OrderEmailService, validEmail } from "./order-email.service";
import { createdOrderUrl, paymentDecision, shouldApplyRemoteUpdate, validRemoteId, validSignature, RemoteOrder } from "./mercadopago-policy";

type LocalOrder = Prisma.OrderGetPayload<{ include: { items: true } }>;

function config() {
  const token = process.env.MP_ACCESS_TOKEN?.trim();
  const secret = process.env.MP_WEBHOOK_SECRET?.trim();
  const seller = process.env.MP_SELLER_ID?.trim();
  if (!token || !secret || !seller || !/^\d{1,20}$/.test(seller)) return null;
  return { token, secret, seller };
}

@Injectable()
export class MercadoPagoService implements OnModuleInit, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>;
  private busy = false;
  private cursor?: string;
  private readonly logger = new Logger(MercadoPagoService.name);
  constructor(private readonly prisma: PrismaService, private readonly emails: OrderEmailService) {}

  enabled() {
    return process.env.ENABLE_MERCADOPAGO_CHECKOUT === "true" && !!config() && !!this.returnUrl();
  }

  private returnUrl() {
    try {
      const url = new URL(process.env.MP_RETURN_BASE_URL || process.env.PUBLIC_SITE_URL || "");
      if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") return null;
      return new URL("/checkout/resultado", url).href;
    } catch { return null; }
  }

  private async api(path: string, options: RequestInit = {}): Promise<unknown> {
    const credentials = config();
    if (!credentials) throw new ServiceUnavailableException("Mercado Pago no configurado.");
    try {
      const response = await fetch("https://api.mercadopago.com/v1/orders" + path, {
        ...options,
        headers: { Authorization: `Bearer ${credentials.token}`, Accept: "application/json",
          "Content-Type": "application/json", ...options.headers },
        redirect: "error",
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error("remote HTTP error");
      return await response.json();
    } catch {
      // Never log the provider response or credentials; the local order remains reserved.
      throw new ServiceUnavailableException("No pudimos verificar Mercado Pago. Reintentá el mismo pedido o consultá por WhatsApp.");
    }
  }

  private async get(id: string): Promise<RemoteOrder> {
    if (!validRemoteId(id)) throw new ServiceUnavailableException("Identificador de pago no válido.");
    const remote = await this.api("/" + encodeURIComponent(id)) as RemoteOrder;
    if (!remote || remote.id !== id) throw new ServiceUnavailableException("Respuesta de pago no válida.");
    return remote;
  }

  async start(order: LocalOrder) {
    if (!this.enabled()) throw new ServiceUnavailableException("Mercado Pago todavía no está habilitado.");
    if (order.status !== "PENDING_PAYMENT") {
      const updated = order.mercadoPagoId ? await this.apply(await this.get(order.mercadoPagoId), order.id) : order;
      return { order: updated || order, paymentUrl: null };
    }
    let remote: RemoteOrder;
    if (order.mercadoPagoId) {
      remote = await this.get(order.mercadoPagoId);
    } else {
      // Retry for a bounded time using the same remote idempotency key and saved payload.
      if (Date.now() - order.createdAt.getTime() > 10 * 60_000) {
        throw new ServiceUnavailableException("El intento requiere revisión de la tienda. Consultá por WhatsApp.");
      }
      if (!order.mercadoPagoRequest) throw new ServiceUnavailableException("El intento requiere revisión.");
      remote = await this.api("", { method: "POST", headers: { "X-Idempotency-Key": order.id },
        body: JSON.stringify(order.mercadoPagoRequest) }) as RemoteOrder;
    }
    const updated = await this.apply(remote, order.id);
    if (!updated) throw new ServiceUnavailableException("No pudimos verificar el pedido.");
    const paymentUrl = updated.status === "PENDING_PAYMENT" && updated.mercadoPagoStatus === "created" &&
      remote.status === "created" ? createdOrderUrl(remote) : null;
    if (updated.status === "PENDING_PAYMENT" && updated.mercadoPagoStatus === "created" && !paymentUrl) {
      throw new ServiceUnavailableException("No pudimos verificar el enlace de pago. Reintentá.");
    }
    return { order: updated, paymentUrl };
  }

  requestFor(order: LocalOrder): Prisma.InputJsonObject {
    const url = this.returnUrl();
    if (!url) throw new ServiceUnavailableException("Mercado Pago no configurado.");
    return {
      type: "online", processing_mode: "manual", capture_mode: "automatic_async",
      total_amount: order.total.toFixed(2), external_reference: order.id,
      expiration_time: "PT30M",
      payer: { email: order.customerEmail! },
      items: order.items.slice().sort((a,b) => a.productId.localeCompare(b.productId)).map(i => ({
        title: i.name.slice(0, 120), quantity: i.quantity, unit_price: i.unitPrice.toFixed(2)
      })),
      config: { online: { success_url: url, failure_url: url, pending_url: url,
        auto_return: "all", retries: { allowed: false } } }
    };
  }

  private async apply(remote: RemoteOrder, expectedId?: string): Promise<LocalOrder | null> {
    const credentials = config();
    if (!credentials || !remote || typeof remote.external_reference !== "string" ||
        !/^[a-zA-Z0-9_-]{1,64}$/.test(remote.external_reference) ||
        (expectedId && remote.external_reference !== expectedId)) {
      throw new ServiceUnavailableException("Respuesta de pago no válida.");
    }
    return this.prisma.$transaction(async tx => {
      const order = await tx.order.findUnique({ where: { id: remote.external_reference }, include: { items: true } });
      if (!order || order.paymentMethod !== "MERCADOPAGO" || !order.checkoutKey || !order.mercadoPagoRequest) return null;
      const decision = paymentDecision(remote, {
        id: order.id, total: Math.round(Number(order.total) * 100), seller: credentials.seller, remoteId: order.mercadoPagoId
      });
      if (decision === "INVALID") throw new ServiceUnavailableException("Datos del pago no coinciden.");
      const updatedAt = new Date(remote.last_updated_date);
      if (!shouldApplyRemoteUpdate(order.mercadoPagoUpdatedAt, updatedAt, order.status, order.mercadoPagoStatus, remote.status, decision)) return order;
      const next = order.status === "PENDING_PAYMENT" && decision === "PAID" ? "PAID" :
        order.status === "PENDING_PAYMENT" && decision === "CANCELLED" ? "CANCELLED" : order.status;
      const state = decision === "REVIEW" || (order.status === "CANCELLED" && decision === "PAID") ||
        (!["PENDING_PAYMENT", "CANCELLED"].includes(order.status) && decision !== "PAID") ? "REVIEW" : remote.status;
      const updated = await tx.order.update({ where: { id: order.id }, data: {
        status: next, mercadoPagoId: remote.id, mercadoPagoStatus: state, mercadoPagoUpdatedAt: updatedAt
      }, include: { items: true } });
      if (next === "CANCELLED" && order.status === "PENDING_PAYMENT") {
        for (const item of order.items.slice().sort((a,b) => a.productId.localeCompare(b.productId))) {
          if (item.quantity <= 0) throw new Error("invalid stock reservation");
          await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
        }
      }
      if (next === "PAID" && order.status === "PENDING_PAYMENT") {
        const settings = await tx.storeSettings.findUniqueOrThrow({ where: { id: "store" } });
        if (!validEmail(settings.contactEmail)) throw new ServiceUnavailableException("Correo comercial no configurado.");
        await this.emails.enqueue(tx, updated, settings);
      }
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async sync(order: LocalOrder) {
    if (!order.mercadoPagoId) throw new ServiceUnavailableException("Pago sin identificador remoto; requiere revisión.");
    const result = await this.apply(await this.get(order.mercadoPagoId), order.id);
    if (!result) throw new ServiceUnavailableException("Pago no verificable.");
    return result;
  }

  async cancel(order: LocalOrder) {
    const current = await this.sync(order);
    if (current.status === "CANCELLED") return;
    if (current.status !== "PENDING_PAYMENT" || !current.mercadoPagoId ||
        !["created", "action_required"].includes(current.mercadoPagoStatus || "")) {
      throw new ServiceUnavailableException("Mercado Pago no permite cancelar este pedido. Revisá el pago en su panel.");
    }
    // The provider atomically decides whether an unpaid order can still be canceled.
    await this.api("/" + encodeURIComponent(current.mercadoPagoId) + "/cancel", {
      method: "POST", headers: { "X-Idempotency-Key": current.id + "-cancel" }
    });
    const confirmed = await this.sync(current);
    if (confirmed.status !== "CANCELLED") {
      throw new ServiceUnavailableException("Cancelación aún no confirmada; reintentá sin modificar el stock.");
    }
  }

  async webhook(id: unknown, requestId: unknown, signature: unknown) {
    const credentials = config();
    if (!credentials || !validRemoteId(id) || !validSignature(id, requestId, signature, credentials.secret)) {
      throw new UnauthorizedException("Notificación no autenticada.");
    }
    // The payload and return URL never establish payment status.
    await this.apply(await this.get(id));
    return { received: true };
  }

  onModuleInit() { this.timer = setInterval(() => void this.reconcile(), 60_000); }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }
  private async reconcile() {
    if (this.busy || !config()) return;
    this.busy = true;
    try {
      // Continue reconciling even when new purchases are disabled.
      const orders = await this.prisma.order.findMany({ where: { paymentMethod: "MERCADOPAGO",
        status: "PENDING_PAYMENT", ...(this.cursor ? { id: { gt: this.cursor } } : {}) }, orderBy: { id: "asc" }, take: 20 });
      this.cursor = orders.length === 20 ? orders[orders.length - 1].id : undefined;
      for (const order of orders) {
        try {
          if (order.mercadoPagoId) {
            await this.apply(await this.get(order.mercadoPagoId), order.id);
          } else if (order.mercadoPagoRequest && Date.now() - order.createdAt.getTime() < 29 * 86400_000) {
            // Recover an ambiguous POST without creating another payment.
            const params = new URLSearchParams({ begin_date: new Date(order.createdAt.getTime() - 60_000).toISOString(),
              end_date: new Date().toISOString(), external_reference: order.id });
            const result = await this.api("?" + params.toString()) as { data?: RemoteOrder[] };
            if (Array.isArray(result?.data) && result.data.length === 1 && validRemoteId(result.data[0].id)) {
              await this.apply(await this.get(result.data[0].id), order.id);
            }
            // An empty search is NOT proof that no payment exists. Keep stock reserved.
          }
        } catch { this.logger.warn("No fue posible reconciliar un pedido Mercado Pago."); }
      }
    } catch { this.logger.warn("Reconciliación Mercado Pago no disponible."); }
    finally { this.busy = false; }
  }
}
