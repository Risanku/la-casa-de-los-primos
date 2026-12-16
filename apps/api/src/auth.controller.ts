import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Patch,
  Post,
  Request,
  UnauthorizedException,
  UseGuards
} from "@nestjs/common";

import { JwtService } from "@nestjs/jwt";
import { compare, hash } from "bcryptjs";
import { createHash } from "crypto";
import { AuthGuard } from "./auth.guard";
import { PrismaService } from "./prisma.service";

type AuthRequest = {
  user: {
    sub: string;
    email: string;
    role: string;
  };
};

const profileSelect = {
  id: true,
  name: true,
  email: true,
  role: true
} as const;

@Controller("auth")
export class AuthController {

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  @Post("login")
  async login(
    @Body() body: {
      email?: string;
      password?: string;
    }
  ) {

    const email =
      typeof body?.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password = body?.password;

    if (!email || typeof password !== "string" || !password) {
      throw new UnauthorizedException(
        "Ingresá correo y contraseña"
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { email }
    });

    if (
      !user ||
      !(await compare(password, user.passwordHash))
    ) {
      throw new UnauthorizedException(
        "Correo o contraseña incorrectos"
      );
    }

    const sessionVersion = createHash("sha256")
      .update(user.passwordHash)
      .digest("hex");

    return {
      token: await this.jwt.signAsync({
        sub: user.id,
        email: user.email,
        role: user.role,
        sessionVersion
      }),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    };
  }

  @Get("me")
  @UseGuards(AuthGuard)
  async me(@Request() request: AuthRequest) {

    const user = await this.prisma.user.findUnique({
      where: { id: request.user.sub },
      select: profileSelect
    });

    if (!user) {
      throw new UnauthorizedException(
        "Usuario no encontrado"
      );
    }

    return user;
  }

  @Patch("profile")
  @UseGuards(AuthGuard)
  async updateProfile(
    @Request() request: AuthRequest,
    @Body() body: { name?: string }
  ) {

    const name =
      typeof body?.name === "string"
        ? body.name.trim()
        : "";

    if (name.length < 2 || name.length > 100) {
      throw new BadRequestException(
        "El nombre debe tener entre 2 y 100 caracteres"
      );
    }

    return this.prisma.user.update({
      where: { id: request.user.sub },
      data: { name },
      select: profileSelect
    });
  }

  @Patch("password")
  @UseGuards(AuthGuard)
  async changePassword(
    @Request() request: AuthRequest,
    @Body() body: {
      currentPassword?: string;
      newPassword?: string;
      confirmPassword?: string;
    }
  ) {

    const current = body?.currentPassword;
    const next = body?.newPassword;
    const confirmation = body?.confirmPassword;

    if (
      typeof current !== "string" ||
      typeof next !== "string" ||
      typeof confirmation !== "string"
    ) {
      throw new BadRequestException(
        "Completá todos los campos"
      );
    }

    if (
      next.length < 10 ||
      Buffer.byteLength(next, "utf8") > 72
    ) {
      throw new BadRequestException(
        "La nueva contraseña debe tener al menos 10 caracteres y no superar 72 bytes"
      );
    }

    if (next !== confirmation) {
      throw new BadRequestException(
        "Las contraseñas no coinciden"
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: request.user.sub }
    });

    if (!user) {
      throw new UnauthorizedException(
        "Usuario no encontrado"
      );
    }

    if (!(await compare(current, user.passwordHash))) {
      throw new BadRequestException(
        "La contraseña actual es incorrecta"
      );
    }

    if (await compare(next, user.passwordHash)) {
      throw new BadRequestException(
        "La nueva contraseña debe ser diferente"
      );
    }

    const passwordHash = await hash(next, 12);

    const updated = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        passwordHash: user.passwordHash
      },
      data: { passwordHash }
    });

    if (updated.count !== 1) {
      throw new ConflictException(
        "La contraseña fue modificada. Volvé a iniciar sesión."
      );
    }

    return {
      success: true,
      message: "Contraseña actualizada correctamente"
    };
  }
}
