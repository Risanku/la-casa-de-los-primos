import { BadRequestException, Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { AuthGuard } from "./auth.guard";
import { PrismaService } from "./prisma.service";
import { OrderEmailService, validEmail } from "./order-email.service";

const STORE_ID = "store";

@Controller("settings")
export class SettingsController {
  constructor(private readonly prisma: PrismaService, private readonly emails: OrderEmailService) {}

  @Get()
  publicSettings() {
    // Los datos bancarios no se exponen en el catálogo público.
    return this.prisma.storeSettings.findUniqueOrThrow({
      where: { id: STORE_ID },
      select: {
        whatsappNumber: true, instagramUrl: true, contactEmail: true,
        pickupEnabled: true, pickupAddress: true, pickupNotes: true,
        deliveryConsultationEnabled: true, deliveryNotes: true,
        transferInstructionsEnabled: true,
      },
    });
  }

  @Get("admin")
  @UseGuards(AuthGuard)
  adminSettings() {
    return this.prisma.storeSettings.findUniqueOrThrow({ where: { id: STORE_ID } });
  }

  @Get("admin/email-status")
  @UseGuards(AuthGuard)
  emailStatus() {
    return this.emails.adminStatus();
  }

  @Patch("admin")
  @UseGuards(AuthGuard)
  async update(@Body() body: Record<string, unknown>) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new BadRequestException("Configuración no válida.");
    }

    const clean = (name: string, max: number, required = false) => {
      const value = body[name];
      if (typeof value !== "string") throw new BadRequestException("Campo no válido: " + name);
      const text = value.trim();
      if ((required && !text) || text.length > max) {
        throw new BadRequestException("Campo vacío o demasiado largo: " + name);
      }
      return text;
    };
    const bool = (name: string) => {
      if (typeof body[name] !== "boolean") throw new BadRequestException("Opción no válida: " + name);
      return body[name] as boolean;
    };

    const whatsappNumber = clean("whatsappNumber", 40, true).replace(/[+\s()-]/g, "");
    if (!/^[1-9]\d{7,14}$/.test(whatsappNumber)) {
      throw new BadRequestException("Ingresá el WhatsApp con código de país, sin el cero inicial (ej.: 59892188981).");
    }

    const instagramUrl = clean("instagramUrl", 200, true);
    try {
      const url = new URL(instagramUrl);
      if (url.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(url.hostname) ||
          url.username || url.password || url.port || url.pathname === "/") {
        throw new Error("URL no válida");
      }
    } catch {
      throw new BadRequestException("Ingresá una dirección HTTPS de Instagram válida.");
    }

    const contactEmail = clean("contactEmail", 254, true);
    if (!validEmail(contactEmail)) {
      throw new BadRequestException("Correo de contacto no válido.");
    }

    const pickupEnabled = bool("pickupEnabled");
    const pickupAddress = clean("pickupAddress", 300, pickupEnabled);
    const pickupNotes = clean("pickupNotes", 1000);
    const deliveryConsultationEnabled = bool("deliveryConsultationEnabled");
    const deliveryNotes = clean("deliveryNotes", 1000);

    const transferInstructionsEnabled = bool("transferInstructionsEnabled");
    const bankName = clean("bankName", 100, transferInstructionsEnabled);
    const bankAccountHolder = clean("bankAccountHolder", 150, transferInstructionsEnabled);
    const bankAccountNumber = clean("bankAccountNumber", 100, transferInstructionsEnabled);
    const bankAccountType = clean("bankAccountType", 80);
    const transferNotes = clean("transferNotes", 1000);

    return this.prisma.storeSettings.update({
      where: { id: STORE_ID },
      data: {
        whatsappNumber, instagramUrl, contactEmail,
        pickupEnabled, pickupAddress, pickupNotes,
        deliveryConsultationEnabled, deliveryNotes,
        transferInstructionsEnabled, bankName, bankAccountHolder, bankAccountNumber,
        bankAccountType, transferNotes
      }
    });
  }
}
