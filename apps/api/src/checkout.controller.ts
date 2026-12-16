import {
  BadRequestException,
  ConflictException,
  Body,
  Controller,
  Post,
  ServiceUnavailableException
} from "@nestjs/common";

import { PrismaService } from "./prisma.service";
import { Prisma } from "@prisma/client";
import { createHash } from "crypto";

import {
  publicPriceCents,
  discountCents,
  fromCents
} from "./pricing";

type PaymentMethod = "MERCADOPAGO" | "TRANSFER";

type CheckoutDto = {
  checkoutKey?: string;
  expectedTotal?: number;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  deliveryMethod: "DELIVERY" | "PICKUP";
  paymentMethod: PaymentMethod;
  address?: string;
  notes?: string;
  items: {
    productId: string;
    quantity: number;
  }[];
};

@Controller("checkout")
export class CheckoutController {

  constructor(
    private readonly prisma: PrismaService
  ) {}

  private async calculate(
    body: CheckoutDto,
    db: Prisma.TransactionClient = this.prisma
  ) {

    if (!body || !Array.isArray(body.items)) {
      throw new BadRequestException(
        "El carrito no es válido"
      );
    }

    if (
      body.paymentMethod !== "MERCADOPAGO" &&
      body.paymentMethod !== "TRANSFER"
    ) {
      throw new BadRequestException(
        "Método de pago no válido"
      );
    }

    if (
      body.deliveryMethod !== "PICKUP" &&
      body.deliveryMethod !== "DELIVERY"
    ) {
      throw new BadRequestException(
        "Método de entrega no válido"
      );
    }

    if (!body.items.length || body.items.length > 100) {
      throw new BadRequestException(
        "Cantidad de productos no válida"
      );
    }

    // Agrupar productos repetidos.

    const quantities = new Map<string, number>();

    for (const item of body.items) {

      if (
        !item ||
        typeof item.productId !== "string" ||
        !item.productId.trim() ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
      ) {
        throw new BadRequestException(
          "Producto o cantidad no válida"
        );
      }

      const quantity =
        (quantities.get(item.productId) || 0)
        + item.quantity;

      if (!Number.isSafeInteger(quantity)) {
        throw new BadRequestException(
          "Cantidad no válida"
        );
      }

      quantities.set(item.productId, quantity);
    }

    const products = await db.product.findMany({
      where: {
        id: {
          in: Array.from(quantities.keys())
        },
        active: true
      }
    });

    const lines = Array.from(quantities.entries()).map(
      ([productId, quantity]) => {

        const product = products.find(
          p => p.id === productId
        );

        if (!product) {
          throw new BadRequestException(
            "Producto no disponible"
          );
        }

        if (quantity > product.stock) {
          throw new BadRequestException(
            `Stock insuficiente para ${product.name}`
          );
        }

        const unitPrice = publicPriceCents(
          Number(product.price)
        );

        const subtotal = unitPrice * quantity;

        if (
          !Number.isSafeInteger(subtotal) ||
          subtotal < 0 ||
          subtotal > 999999999999
        ) {
          throw new BadRequestException(
            "Importe fuera del rango permitido"
          );
        }

        return {
          productId: product.id,
          name: product.name,
          quantity,
          unitPrice,
          subtotal
        };
      }
    );

    const subtotal = lines.reduce(
      (sum, line) => sum + line.subtotal,
      0
    );

    if (
      !Number.isSafeInteger(subtotal) ||
      subtotal > 999999999999
    ) {
      throw new BadRequestException(
        "Total fuera del rango permitido"
      );
    }

    const discount = discountCents(
      subtotal,
      body.paymentMethod
    );

    return {
      paymentMethod: body.paymentMethod,
      deliveryMethod: body.deliveryMethod,
      subtotal: fromCents(subtotal),
      discountPercent:
        body.paymentMethod === "TRANSFER" ? 10 : 0,
      discountAmount: fromCents(discount),
      shippingCost:
        body.deliveryMethod === "PICKUP" ? 0 : null,
      shippingPending:
        body.deliveryMethod === "DELIVERY",
      total: fromCents(subtotal - discount),
      items: lines.map(line => ({
        ...line,
        unitPrice: fromCents(line.unitPrice),
        subtotal: fromCents(line.subtotal)
      }))
    };
  }

  // Cotizacion: no genera pedidos ni realiza cobros.

  @Post("quote")
  async quote(@Body() body: CheckoutDto) {
    return this.calculate(body);
  }

  // Bloqueo temporal hasta completar los pagos.

  private receipt(order: {
    id: string;
    number: number;
    status: string;
    subtotal: Prisma.Decimal;
    discountAmount: Prisma.Decimal;
    total: Prisma.Decimal;
    paymentMethod: string | null;
  }) {
    return {
      orderId: order.id,
      orderNumber: order.number,
      status: order.status,
      paymentMethod: order.paymentMethod,
      subtotal: Number(order.subtotal),
      discountAmount: Number(order.discountAmount),
      total: Number(order.total)
    };
  }

  @Post()
  async create(@Body() body: CheckoutDto) {

    // Habilitar solamente durante pruebas locales.
    if (process.env.ENABLE_TRANSFER_CHECKOUT !== "true") {
      throw new ServiceUnavailableException(
        "La confirmación de pedidos todavía no está habilitada"
      );
    }

    if (!body || body.paymentMethod !== "TRANSFER") {
      throw new BadRequestException(
        "Método de pago todavía no disponible"
      );
    }

    if (body.deliveryMethod !== "PICKUP") {
      throw new BadRequestException(
        "El envío a domicilio todavía no está habilitado"
      );
    }

    const clean = (
      value: unknown,
      max: number,
      required = false
    ): string => {

      if (value === undefined || value === null) {
        value = "";
      }

      if (typeof value !== "string") {
        throw new BadRequestException("Datos no válidos");
      }

      const result = value.trim();

      if (
        (required && !result) ||
        result.length > max
      ) {
        throw new BadRequestException("Datos no válidos");
      }

      return result;
    };

    const customerName = clean(body.customerName, 150, true);
    const customerPhone = clean(body.customerPhone, 40, true);
    const customerEmail = clean(body.customerEmail, 254);
    const notes = clean(body.notes, 1000);

    if (
      customerEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
    ) {
      throw new BadRequestException("Correo no válido");
    }

    const checkoutKey = body.checkoutKey;

    if (
      typeof checkoutKey !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(checkoutKey)
    ) {
      throw new BadRequestException(
        "Identificador de compra no válido"
      );
    }

    const expectedTotal = body.expectedTotal;

    if (
      typeof expectedTotal !== "number" ||
      !Number.isFinite(expectedTotal) ||
      expectedTotal < 0
    ) {
      throw new BadRequestException("Importe no válido");
    }

    if (
      !Array.isArray(body.items) ||
      !body.items.length ||
      body.items.length > 100
    ) {
      throw new BadRequestException("Carrito no válido");
    }

    const fingerprint = createHash("sha256")
      .update(JSON.stringify({
        customerName,
        customerPhone,
        customerEmail,
        notes,
        paymentMethod: body.paymentMethod,
        deliveryMethod: body.deliveryMethod,
        expectedTotal,
        items: body.items
      }))
      .digest("hex");

    const existing = await this.prisma.order.findUnique({
      where: { checkoutKey }
    });

    if (existing) {
      if (existing.checkoutFingerprint !== fingerprint) {
        throw new ConflictException(
          "La clave corresponde a otro pedido"
        );
      }

      return this.receipt(existing);
    }

    try {

      const order = await this.prisma.$transaction(
        async tx => {

          const quote = await this.calculate(body, tx);

          if (
            Math.round(expectedTotal * 100) !==
            Math.round(quote.total * 100)
          ) {
            throw new ConflictException(
              "Los precios cambiaron. Actualizá el carrito."
            );
          }

          // Reservar stock de manera atomica.

          for (const item of quote.items.sort(
            (a, b) => a.productId.localeCompare(b.productId)
          )) {

            const updated = await tx.product.updateMany({
              where: {
                id: item.productId,
                active: true,
                stock: { gte: item.quantity }
              },
              data: {
                stock: { decrement: item.quantity }
              }
            });

            if (updated.count !== 1) {
              throw new ConflictException(
                `Stock insuficiente para ${item.name}`
              );
            }
          }

          return tx.order.create({
            data: {
              checkoutKey,
              checkoutFingerprint: fingerprint,
              customerName,
              customerPhone,
              customerEmail: customerEmail || null,
              notes: notes || null,
              deliveryMethod: "PICKUP",
              paymentMethod: "TRANSFER",
              status: "PENDING_PAYMENT",
              subtotal: quote.subtotal,
              discountPercent: quote.discountPercent,
              discountAmount: quote.discountAmount,
              shippingCost: 0,
              total: quote.total,
              items: {
                create: quote.items.map(item => ({
                  productId: item.productId,
                  name: item.name,
                  quantity: item.quantity,
                  unitPrice: item.unitPrice,
                  subtotal: item.subtotal
                }))
              }
            }
          });
        },
        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable
        }
      );

      return this.receipt(order);

    } catch (error) {

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2002" || error.code === "P2034")
      ) {

        const previous = await this.prisma.order.findUnique({
          where: { checkoutKey }
        });

        if (
          previous &&
          previous.checkoutFingerprint === fingerprint
        ) {
          return this.receipt(previous);
        }

        throw new ConflictException(
          "El pedido no pudo confirmarse. Reintentá."
        );
      }

      throw error;
    }
  }

  @Post("webhook")
  async webhook() {
    throw new ServiceUnavailableException(
      "La integración de pagos todavía no está habilitada"
    );
  }
}
