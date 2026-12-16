import { Body, Controller, Get, Post, Request, UnauthorizedException, UseGuards } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { compare } from "bcryptjs";
import { AuthGuard } from "./auth.guard";
import { PrismaService } from "./prisma.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  @Post("login")
  async login(@Body() body: { email?: string; password?: string }) {
    const email = body.email?.trim().toLowerCase();
    if (!email || !body.password) throw new UnauthorizedException("Ingresá correo y contraseña");
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await compare(body.password, user.passwordHash))) {
      throw new UnauthorizedException("Correo o contraseña incorrectos");
    }
    return {
      token: await this.jwt.signAsync({ sub: user.id, email: user.email, role: user.role }),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@Request() request: { user: { sub: string; email: string; role: string } }) {
    return request.user;
  }
}
