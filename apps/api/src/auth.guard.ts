import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from "@nestjs/common";

import { JwtService } from "@nestjs/jwt";
import { createHash } from "crypto";
import { PrismaService } from "./prisma.service";

@Injectable()
export class AuthGuard implements CanActivate {

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext) {

    const request =
      context.switchToHttp().getRequest();

    const token =
      request.headers.authorization
        ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      throw new UnauthorizedException(
        "Tenés que iniciar sesión"
      );
    }

    let payload;

    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException(
        "La sesión venció o no es válida"
      );
    }

    if (
      typeof payload.sub !== "string" ||
      typeof payload.sessionVersion !== "string"
    ) {
      throw new UnauthorizedException(
        "Volvé a iniciar sesión"
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        passwordHash: true
      }
    });

    if (!user || user.role !== "ADMIN") {
      throw new UnauthorizedException(
        "Usuario no autorizado"
      );
    }

    const version = createHash("sha256")
      .update(user.passwordHash)
      .digest("hex");

    if (payload.sessionVersion !== version) {
      throw new UnauthorizedException(
        "La sesión ya no es válida"
      );
    }

    request.user = {
      sub: user.id,
      email: user.email,
      role: user.role
    };

    return true;
  }
}
