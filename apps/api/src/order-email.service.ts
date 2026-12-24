import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { Prisma, OrderEmail } from "@prisma/client";
import { createTransport } from "nodemailer";
import { randomUUID } from "crypto";
import { PrismaService } from "./prisma.service";

export function validEmail(value: string): boolean {
  // Una sola dirección; sin nombres, listas de destinatarios ni saltos de línea.
  if (value.length > 254 || /[\s,;<>:"\\()\[\]]/.test(value)) return false;
  const parts = value.split("@");
  if (parts.length !== 2 || !parts[0] || parts[0].length > 64 || parts[0].startsWith(".") ||
      parts[0].endsWith(".") || parts[0].includes("..")) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^`{|}~-]+$/.test(parts[0]) &&
    /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/.test(parts[1]);
}

type EmailOrder = Prisma.OrderGetPayload<{ include: { items: true } }>;
type EmailSettings = { contactEmail: string; pickupAddress: string; pickupNotes: string; whatsappNumber: string };
const money = (value: Prisma.Decimal | number) =>
  new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", currencyDisplay: "code" }).format(Number(value));

export function emailMode() {
  return process.env.ORDER_EMAIL_MODE === "smtp" ? "smtp" : "preview";
}

export function buildOrderEmails(order: EmailOrder, settings: EmailSettings) {
  const list = order.items.map(item => `${item.quantity} × ${item.name} — ${money(item.subtotal)}`).join("\n");
  const summary = [
    "Productos:", list, "", `Subtotal: ${money(order.subtotal)}`,
    `Descuento por transferencia: ${money(order.discountAmount)}`,
    `Total: ${money(order.total)}`, "", "Entrega: retiro en el local",
    settings.pickupAddress, settings.pickupNotes
  ].filter((line, index, lines) => line || lines[index - 1]).join("\n");
  const instructions = order.transferInstructions;
  let payment = "Las instrucciones de transferencia no están habilitadas. No realices pagos; consultá con la tienda.";
  if (instructions && typeof instructions === "object" && !Array.isArray(instructions)) {
    const field = (key: string): string => {
      const value = instructions[key];
      return typeof value === "string" ? value : "";
    };
    payment = [
      "Datos de transferencia (UYU):", `Banco: ${field("bankName")}`,
      `Titular: ${field("accountHolder")}`, `Cuenta: ${field("accountNumber")}`,
      field("accountType") ? `Tipo: ${field("accountType")}` : "",
      field("notes"), "Enviá el comprobante por WhatsApp para que podamos verificar el pago."
    ].filter(Boolean).join("\n");
  }
  if (order.paymentMethod === "MERCADOPAGO") {
    return [
      { kind: "CUSTOMER", recipient: order.customerEmail!, subject: `Pago confirmado #${order.number} | La Casa de los Primos`, body: [
        `¡Hola, ${order.customerName}!`, `Mercado Pago confirmó el pago del pedido #${order.number}.`, "", summary, "",
        `Consultas: ${settings.contactEmail} / WhatsApp +${settings.whatsappNumber}`].join("\n") },
      { kind: "STORE", recipient: settings.contactEmail, subject: `Pedido pago #${order.number} | La Casa de los Primos`, body: [
        `Mercado Pago confirmó el pedido #${order.number}.`, `Cliente: ${order.customerName}`, `Teléfono: ${order.customerPhone}`,
        `Correo: ${order.customerEmail}`, order.notes || "", "", summary, "", "Revisá el pedido en el panel antes de preparar."].join("\n") }
    ];
  }
  const customer = [
    `¡Hola, ${order.customerName}!`, "", `Recibimos tu pedido #${order.number} en La Casa de los Primos.`,
    "Estado: pendiente de pago. Este correo confirma la recepción del pedido, no el cobro.",
    "", summary, "", payment, "", `Consultas: ${settings.contactEmail} / WhatsApp +${settings.whatsappNumber}`,
    "¡Gracias por tu compra!"
  ].join("\n");
  const store = [
    `Ingresó un nuevo pedido #${order.number}.`, "",
    `Cliente: ${order.customerName}`, `Teléfono: ${order.customerPhone}`, `Correo: ${order.customerEmail}`,
    order.notes ? `Notas: ${order.notes}` : "", "", summary, "",
    "Estado: pendiente de pago.", "Revisá el pedido en el panel administrativo. Verificá la transferencia antes de confirmar el pago y pasar a preparación."
  ].join("\n");
  return [
    { kind: "CUSTOMER", recipient: order.customerEmail!, subject: `Recibimos tu pedido #${order.number} | La Casa de los Primos`, body: customer },
    { kind: "STORE", recipient: settings.contactEmail, subject: `Nuevo pedido #${order.number} para revisar | La Casa de los Primos`, body: store }
  ];
}

function smtpConfiguration() {
  const host = process.env.SMTP_HOST?.trim() || "";
  const port = Number(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS || "";
  const from = process.env.SMTP_FROM?.trim() || "";
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 ||
      !validEmail(from) || Boolean(user) !== Boolean(pass)) return null;
  return { host, port, user, pass, from };
}
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
} as Record<string, string>)[ch] || ch);
const MAX_ATTEMPTS = 6;
const LEASE_MS = 5 * 60_000;

@Injectable()
export class OrderEmailService implements OnModuleInit, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>;
  private busy = false;
  private stopped = false;
  private readonly logger = new Logger(OrderEmailService.name);

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.process(), 15_000);
    void this.process();
  }
  onModuleDestroy() {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
  }

  async enqueue(tx: Prisma.TransactionClient, order: EmailOrder, settings: EmailSettings) {
    await tx.orderEmail.createMany({
      data: buildOrderEmails(order, settings).map(message => ({
        ...message,
        orderId: order.id,
        status: emailMode() === "smtp" ? "QUEUED" : "PREVIEW"
      }))
    });
  }

  async adminStatus() {
    const [counts, recent] = await Promise.all([
      this.prisma.orderEmail.groupBy({ by: ["status"], _count: { _all: true } }),
      this.prisma.orderEmail.findMany({
        orderBy: { createdAt: "desc" }, take: 12,
        select: {
          id: true, kind: true, recipient: true, subject: true, body: true,
          attempts: true, status: true, createdAt: true, sentAt: true,
          order: { select: { number: true } }
        }
      })
    ]);
    return { mode: emailMode(), smtpConfigured: !!smtpConfiguration(), counts, recent };
  }

  private async process() {
    if (this.busy || this.stopped || emailMode() !== "smtp") return;
    const config = smtpConfiguration();
    if (!config) return;
    this.busy = true;
    try {
      const now = new Date();
      // Recuperar un trabajo interrumpido sin permitir dos workers simultáneos.
      await this.prisma.orderEmail.updateMany({
        where: { status: "SENDING", lockedUntil: { lte: now }, attempts: { gte: MAX_ATTEMPTS } },
        data: { status: "FAILED", lockToken: null, lockedUntil: null }
      });
      const jobs = await this.prisma.orderEmail.findMany({
        where: {
          attempts: { lt: MAX_ATTEMPTS },
          OR: [
            { status: "QUEUED", nextAttemptAt: { lte: now } },
            { status: "SENDING", lockedUntil: { lte: now } }
          ]
        },
        orderBy: { createdAt: "asc" }, take: 8
      });
      for (const job of jobs) {
        if (this.stopped) break;
        const token = randomUUID();
        const claim = await this.prisma.orderEmail.updateMany({
          where: {
            id: job.id, attempts: job.attempts,
            OR: [
              { status: "QUEUED", nextAttemptAt: { lte: new Date() } },
              { status: "SENDING", lockedUntil: { lte: new Date() } }
            ]
          },
          data: { status: "SENDING", attempts: { increment: 1 }, lockToken: token, lockedUntil: new Date(Date.now() + LEASE_MS) }
        });
        if (claim.count === 1) await this.send(job, token, config);
      }
    } catch {
      this.logger.warn("No se pudo procesar la cola de correos; se volverá a intentar.");
    } finally {
      this.busy = false;
    }
  }

  private async send(job: OrderEmail, token: string, config: NonNullable<ReturnType<typeof smtpConfiguration>>) {
    const transport = createTransport({
      host: config.host, port: config.port, secure: config.port === 465,
      requireTLS: config.port !== 465,
      ...(config.user ? { auth: { user: config.user, pass: config.pass } } : {}),
      connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 35_000,
      disableFileAccess: true, disableUrlAccess: true
    });
    try {
      const result = await transport.sendMail({
        from: { name: "La Casa de los Primos", address: config.from },
        to: { name: "", address: job.recipient },
        subject: job.subject, text: job.body,
        messageId: `<pedido-${job.id}@${config.from.split("@")[1]}>`,
        html: `<div style="background:#f7f1df;padding:24px;font-family:Arial,sans-serif;color:#303216"><div style="max-width:620px;margin:auto;background:white;border-radius:16px;padding:24px"><h2 style="color:#77772f;margin:0 0 18px">La Casa de los Primos</h2><div style="font-size:15px;line-height:1.6">${escapeHtml(job.body).replace(/\n/g, "<br>")}</div></div></div>`
      });
      if (!result.accepted.length || result.rejected.length) throw new Error("Destinatario no aceptado");
    } catch {
      const attempts = job.attempts + 1;
      await this.prisma.orderEmail.updateMany({
        where: { id: job.id, lockToken: token },
        data: {
          status: attempts >= MAX_ATTEMPTS ? "FAILED" : "QUEUED",
          nextAttemptAt: new Date(Date.now() + Math.min(60 * 60_000, 60_000 * 2 ** attempts)),
          lockToken: null, lockedUntil: null
        }
      });
      return;
    } finally {
      transport.close();
    }
    // Si el SMTP aceptó el mensaje pero falla la escritura, el lease permite recuperarlo.
    await this.prisma.orderEmail.updateMany({
      where: { id: job.id, lockToken: token },
      data: { status: "SENT", sentAt: new Date(), lockToken: null, lockedUntil: null }
    });
  }
}

