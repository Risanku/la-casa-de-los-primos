import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { randomUUID } from "crypto";
import { mkdirSync } from "fs";
import { diskStorage } from "multer";
import { extname, join } from "path";
import { AuthGuard } from "./auth.guard";
import { PrismaService } from "./prisma.service";

const uploadDir = join(process.cwd(), "uploads");
mkdirSync(uploadDir, { recursive: true });
const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
type ProductInput = { name?: string; description?: string | null; price?: number | string; stock?: number | string; active?: boolean; featured?: boolean };

@Controller("products")
export class ProductsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.product.findMany({ where: { active: true }, orderBy: [{ featured: "desc" }, { createdAt: "desc" }] });
  }

  @Get("admin")
  @UseGuards(AuthGuard)
  adminList() {
    return this.prisma.product.findMany({ orderBy: { updatedAt: "desc" } });
  }

  @Post("admin")
  @UseGuards(AuthGuard)
  async create(@Body() body: ProductInput) {
    const data = this.validate(body, true);
    const baseSlug = slugify(String(data.name));
    let slug = baseSlug;
    let suffix = 2;
    while (await this.prisma.product.findUnique({ where: { slug } })) slug = `${baseSlug}-${suffix++}`;
    return this.prisma.product.create({
      data: {
        name: String(data.name),
        slug,
        description: data.description === null ? null : String(data.description || ""),
        price: Number(data.price),
        stock: Number(data.stock || 0),
        active: data.active === undefined ? true : Boolean(data.active),
        featured: Boolean(data.featured),
      },
    });
  }

  @Patch("admin/:id")
  @UseGuards(AuthGuard)
  async update(@Param("id") id: string, @Body() body: ProductInput) {
    await this.requireProduct(id);
    return this.prisma.product.update({ where: { id }, data: this.validate(body, false) });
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
