import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { ProductsController } from "./products.controller";
import { CheckoutController } from "./checkout.controller";
import { OrdersController } from "./orders.controller";
import { AuthController } from "./auth.controller";
import { AuthGuard } from "./auth.guard";
import { PrismaService } from "./prisma.service";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: [".env", "../../.env"] }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>("JWT_SECRET") || "cambiar-en-produccion",
        signOptions: { expiresIn: "12h" },
      }),
    }),
  ],
  controllers: [ProductsController, CheckoutController, AuthController, OrdersController],
  providers: [PrismaService, AuthGuard],
})
export class AppModule {}
