import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { ProductsController } from "./products.controller";
import { CheckoutController } from "./checkout.controller";
import { OrdersController } from "./orders.controller";
import { AuthController } from "./auth.controller";
import { AuthGuard } from "./auth.guard";
import { SettingsController } from "./settings.controller";
import { OrderEmailService } from "./order-email.service";
import { MercadoPagoService } from "./mercadopago.service";
import { PrismaService } from "./prisma.service";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: [".env", "../../.env"] }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>("JWT_SECRET")?.trim();
        if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
          throw new Error("Configurá JWT_SECRET con un valor aleatorio de al menos 32 bytes.");
        }

        return {
          secret,
          signOptions: { algorithm: "HS256", expiresIn: "12h" },
          verifyOptions: { algorithms: ["HS256"] },
        };
      },
    }),
  ],
  controllers: [ProductsController, CheckoutController, AuthController, OrdersController, SettingsController],
  providers: [PrismaService, AuthGuard, OrderEmailService, MercadoPagoService],
})
export class AppModule {}

