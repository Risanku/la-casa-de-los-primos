import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { randomUUID } from "crypto";
import { mkdirSync } from "fs";
import { diskStorage } from "multer";
import { extname, join } from "path";
import { AuthGuard } from "./auth.guard";
import { Prisma } from "@prisma/client";
import { PrismaService } from "./prisma.service";

const uploadDir = join(process.cwd(), "uploads");
mkdirSync(uploadDir, { recursive: true });
const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
type ProductInput = { name?: string; description?: string | null; price?: number | string; stock?: number | string; active?: boolean; featured?: boolean;
  sku?: string | null; size?: string | null; color?: string | null; cost?: number | string | null;
  groupName?: string | null; categoryName?: string | null; brandName?: string | null;
};
type CatalogFields = { sku?: string | null; size?: string | null; color?: string | null; cost?: number | null; groupId?: string | null; name?: string };
const groupSelect = {
  id: true, name: true,
  category: { select: { id: true, name: true } },
  brand: { select: { id: true, name: true } },
} as const;

@Controller("products")
export class ProductsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.product.findMany({
      where: { active: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true, name: true, slug: true, description: true, imageUrl: true,
        price: true, stock: true, active: true, featured: true, createdAt: true,
        sku: true, size: true, color: true, group: { select: groupSelect },
      },
    });
  }

  @Get("admin")
  @UseGuards(AuthGuard)
  adminList() {
    return this.prisma.product.findMany({
      orderBy: { updatedAt: "desc" },
      include: { group: { select: groupSelect } },
    });
  }

  @Post("admin")
  @UseGuards(AuthGuard)
  async create(@Body() body: ProductInput) {
    const data = this.validate(body, true);
    try {
      return await this.prisma.$transaction(async tx => {
        const catalog = await this.catalogFields(tx, body);
        const name = catalog.name || String(data.name);
        const baseSlug = slugify(name) || randomUUID();
        let slug = baseSlug;
        let suffix = 2;
        while (await tx.product.findUnique({ where: { slug } })) slug = `${baseSlug}-${suffix++}`;
        return tx.product.create({
          data: {
            ...catalog, name, slug,
            description: data.description === null ? null : String(data.description || ""),
            price: Number(data.price),
            stock: Number(data.stock || 0),
            active: data.active === undefined ? true : Boolean(data.active),
            featured: Boolean(data.featured),
          },
        });
      });
    } catch (error) { this.handleCatalogError(error); }
  }

  @Patch("admin/:id")
  @UseGuards(AuthGuard)
  async update(@Param("id") id: string, @Body() body: ProductInput) {
    await this.requireProduct(id);
    const data = this.validate(body, false);
    try {
      return await this.prisma.$transaction(async tx => {
        const catalog = await this.catalogFields(tx, body);
        return tx.product.update({ where: { id }, data: { ...data, ...catalog } });
      });
    } catch (error) { this.handleCatalogError(error); }
  }

  private handleCatalogError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new BadRequestException("El código SKU ya existe o la referencia está duplicada.");
    }
    throw error;
  }

  private async catalogFields(tx: Prisma.TransactionClient, body: ProductInput): Promise<CatalogFields> {
    const data: CatalogFields = {};
    const clean = (value: unknown, label: string, limit = 150) => {
      if (value === null || value === undefined) return null;
      if (typeof value !== "string" || value.trim().length > limit) throw new BadRequestException(label + " no válido");
      return value.trim() || null;
    };
    if (body.sku !== undefined) data.sku = clean(body.sku, "SKU", 100);
    if (body.size !== undefined) data.size = clean(body.size, "Talle", 80);
    if (body.color !== undefined) data.color = clean(body.color, "Color", 80);
    if (body.cost !== undefined) {
      if (body.cost === null || body.cost === "") data.cost = null;
      else {
        const cost = Number(body.cost);
        if (!Number.isFinite(cost) || cost < 0 || cost > 9999999999.99) throw new BadRequestException("Costo no válido");
        data.cost = cost;
      }
    }
    if ([body.groupName, body.categoryName, body.brandName].some(v => v !== undefined)) {
      const name = clean(body.groupName, "Nombre del modelo", 200);
      const categoryName = clean(body.categoryName, "Categoría");
      const brandName = clean(body.brandName, "Marca");
      if (!categoryName && !brandName && !name) {
        data.groupId = null;
      } else {
        if (!name || !categoryName || !brandName) throw new BadRequestException("Completá categoría, marca y nombre del producto.");
        const category = await tx.category.upsert({ where: { name: categoryName }, update: {}, create: { name: categoryName } });
        const brand = await tx.brand.upsert({ where: { name: brandName }, update: {}, create: { name: brandName } });
        const group = await tx.productGroup.upsert({
          where: { categoryId_brandId_name: { categoryId: category.id, brandId: brand.id, name } },
          update: {}, create: { categoryId: category.id, brandId: brand.id, name },
        });
        data.groupId = group.id;
        const parts = [data.size && data.size !== "Único" ? data.size : null,
          data.color && !name.toLocaleLowerCase().includes(data.color.toLocaleLowerCase()) ? data.color : null].filter(Boolean);
        data.name = name + (parts.length ? " · " + parts.join(" / ") : "");
      }
    }
    return data;
  }

  @Post("admin/:id/image")
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor("image", {
    storage: diskStorage({
      destination: uploadDir,
      filename: (_request, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
      const valid = file.mimetype.startsWith("image/");
      callback(valid ? null : new BadRequestException("El archivo debe ser una imagen"), valid);
    },
  }))
  async uploadImage(@Param("id") id: string, @UploadedFile() file?: Express.Multer.File) {
    await this.requireProduct(id);
    if (!file) throw new BadRequestException("Seleccioná una imagen");
    const baseUrl = process.env.API_PUBLIC_URL || "http://localhost:4000";
    return this.prisma.product.update({ where: { id }, data: { imageUrl: `${baseUrl}/uploads/${file.filename}` } });
  }

  private async requireProduct(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException("Producto no encontrado");
    return product;
  }

  private validate(body: ProductInput, creating: boolean) {
    const data: Record<string, string | number | boolean | null> = {};
    if (body.name !== undefined) {
      const name = body.name.trim();
      if (!name) throw new BadRequestException("El nombre es obligatorio");
      data.name = name;
    } else if (creating) throw new BadRequestException("El nombre es obligatorio");
    if (body.description !== undefined) data.description = body.description?.trim() || null;
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) throw new BadRequestException("El precio no es válido");
      data.price = price;
    } else if (creating) throw new BadRequestException("El precio es obligatorio");
    if (body.stock !== undefined) {
      const stock = Number(body.stock);
      if (!Number.isInteger(stock) || stock < 0) throw new BadRequestException("El stock no es válido");
      data.stock = stock;
    }
    if (body.active !== undefined) data.active = Boolean(body.active);
    if (body.featured !== undefined) data.featured = Boolean(body.featured);
    return data;
  }
}
