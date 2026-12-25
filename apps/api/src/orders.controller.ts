import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Query,
  Request,
  UseGuards
} from "@nestjs/common";

import { OrderStatus, Prisma } from "@prisma/client";
import { AuthGuard } from "./auth.guard";
import { MercadoPagoService } from "./mercadopago.service";
import { PrismaService } from "./prisma.service";

type AdminRequest = {
  user: {
    sub: string;
    role: string;
  };
};

const orderSelect = {
  id: true,
  number: true,
  customerName: true,
  customerPhone: true,
  customerEmail: true,
  deliveryMethod: true,
  address: true,
  notes: true,
  status: true,
  paymentMethod: true,
  mercadoPagoId: true,
  mercadoPagoStatus: true,
  subtotal: true,
  discountPercent: true,
  discountAmount: true,
  shippingCost: true,
  total: true,
  createdAt: true,
  updatedAt: true,
  items: true
} satisfies Prisma.OrderSelect;

@Controller("orders/admin")
@UseGuards(AuthGuard)
export class OrdersController {

  constructor(
    private readonly prisma: PrismaService,
    private readonly mercadoPago: MercadoPagoService
  ) {}

  private async requireAdmin(request: AdminRequest) {

    if (
      !request.user?.sub ||
      request.user.role !== "ADMIN"
    ) {
      throw new ForbiddenException(
        "Acceso exclusivo para administradores"
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: request.user.sub },
      select: { role: true }
    });

    if (!user || user.role !== "ADMIN") {
      throw new ForbiddenException(
        "Administrador no autorizado"
      );
    }
  }

  // LISTADO Y BUSQUEDA DE PEDIDOS

  @Get()
  async list(
    @Request() request: AdminRequest,
    @Query("status") status?: string,
    @Query("search") search?: string,
    @Query("page") page?: string
  ) {

    await this.requireAdmin(request);

    const where: Prisma.OrderWhereInput = {};

    if (status && status !== "ALL") {

      if (!Object.values(OrderStatus).includes(
        status as OrderStatus
      )) {
        throw new BadRequestException(
          "Estado no válido"
        );
      }

      where.status = status as OrderStatus;
    }

    const term = (search || "").trim().slice(0, 150);

    if (term) {

      where.OR = [
        {
          customerName: {
            contains: term,
            mode: "insensitive"
          }
        },
        {
          customerPhone: {
            contains: term
          }
        },
        {
          customerEmail: {
            contains: term,
            mode: "insensitive"
          }
        }
      ];

      const number = Number(term.replace(/^#/, ""));

      if (
        Number.isInteger(number) &&
        number > 0 &&
        number <= 2147483647
      ) {
        where.OR.push({ number });
      }
    }

    const currentPage = Number(page || 1);

    if (
      !Number.isInteger(currentPage) ||
      currentPage < 1 ||
      currentPage > 100000
    ) {
      throw new BadRequestException("Página no válida");
    }

    const pageSize = 50;

    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        select: orderSelect,
        orderBy: { number: "desc" },
        skip: (currentPage - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.order.count({ where })
    ]);

    return {
      orders,
      total,
      page: currentPage,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  }

  // INDICADORES GENERALES

  @Get("metrics")
  async metrics(@Request() request: AdminRequest) {

    await this.requireAdmin(request);

    const groups = await this.prisma.order.groupBy({
      by: ["status"],
      _count: { _all: true }
    });

    const counts = {
      PENDING_PAYMENT: 0,
      PAID: 0,
      PREPARING: 0,
      READY: 0,
      DELIVERED: 0,
      CANCELLED: 0
    };

    for (const group of groups) {
      counts[group.status] = group._count._all;
    }

    return {
      total: Object.values(counts).reduce(
        (sum, count) => sum + count, 0
      ),
      pending: counts.PENDING_PAYMENT,
      paid: counts.PAID,
      preparing: counts.PREPARING,
      ready: counts.READY,
      delivered: counts.DELIVERED,
      cancelled: counts.CANCELLED
    };
  }

  // DETALLE DE UN PEDIDO

  @Get(":id")
  async detail(
    @Request() request: AdminRequest,
    @Param("id") id: string
  ) {

    await this.requireAdmin(request);

    const order = await this.prisma.order.findUnique({
      where: { id },
      select: orderSelect
    });

    if (!order) {
      throw new NotFoundException(
        "Pedido no encontrado"
      );
    }

    return order;
  }

  // CAMBIAR ESTADO Y DEVOLVER STOCK

  @Patch(":id/status")
  async changeStatus(
    @Request() request: AdminRequest,
    @Param("id") id: string,
    @Body() body: { status?: OrderStatus }
  ) {

    await this.requireAdmin(request);

    const next = body?.status;

    if (
      !next ||
      !Object.values(OrderStatus).includes(next)
    ) {
      throw new BadRequestException(
        "Estado no válido"
      );
    }

    const transitions: Record<OrderStatus, OrderStatus[]> = {
      PENDING_PAYMENT: ["PAID", "CANCELLED"],
      PAID: ["PREPARING"],
      PREPARING: ["READY"],
      READY: ["DELIVERED"],
      DELIVERED: [],
      CANCELLED: []
    };

    const candidate = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (candidate?.paymentMethod === "MERCADOPAGO") {
      if (next === "CANCELLED") {
        if (candidate.status !== "CANCELLED") await this.mercadoPago.cancel(candidate);
        return this.prisma.order.findUniqueOrThrow({ where: { id }, select: orderSelect });
      }
      if (["PREPARING", "READY", "DELIVERED"].includes(next)) await this.mercadoPago.sync(candidate);
    }

    try {

      return await this.prisma.$transaction(
        async tx => {

          const order = await tx.order.findUnique({
            where: { id },
            include: { items: true }
          });

          if (!order) {
            throw new NotFoundException(
              "Pedido no encontrado"
            );
          }

          // Un reintento no vuelve a modificar el stock.

          if (order.status === next) {
            return tx.order.findUniqueOrThrow({
              where: { id },
              select: orderSelect
            });
          }

          if (!transitions[order.status].includes(next)) {
            throw new ConflictException(
              "No se permite ese cambio de estado"
            );
          }

          if (order.paymentMethod === "MERCADOPAGO" && ["PREPARING", "READY", "DELIVERED"].includes(next) &&
              order.mercadoPagoStatus !== "processed") {
            throw new ConflictException("El pago de Mercado Pago requiere revisión.");
          }

          // Confirmacion manual solo para transferencias.

          if (
            next === "PAID" &&
            order.paymentMethod !== "TRANSFER"
          ) {
            throw new ConflictException(
              "Este pago no admite confirmación manual"
            );
          }

          // Solo cancelar pedidos con reserva conocida.

          if (
            next === "CANCELLED" &&
            (
              order.paymentMethod !== "TRANSFER" ||
              !order.checkoutKey ||
              !order.checkoutFingerprint ||
              !order.items.length
            )
          ) {
            throw new ConflictException(
              "No se puede verificar la reserva de stock"
            );
          }

          const updated = await tx.order.updateMany({
            where: {
              id,
              status: order.status
            },
            data: {
              status: next
            }
          });

          if (updated.count !== 1) {
            throw new ConflictException(
              "El pedido fue modificado. Actualizá la página."
            );
          }

          if (next === "CANCELLED") {

            for (const item of order.items.sort(
              (a, b) => a.productId.localeCompare(b.productId)
            )) {

              if (item.quantity <= 0) {
                throw new ConflictException(
                  "Cantidad de producto no válida"
                );
              }

              await tx.product.update({
                where: {
                  id: item.productId
                },
                data: {
                  stock: {
                    increment: item.quantity
                  }
                }
              });
            }
          }

          return tx.order.findUniqueOrThrow({
            where: { id },
            select: orderSelect
          });
        },
        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable
        }
      );

    } catch (error) {

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        throw new ConflictException(
          "El pedido fue modificado. Actualizá y reintentá."
        );
      }

      throw error;
    }
  }
}

