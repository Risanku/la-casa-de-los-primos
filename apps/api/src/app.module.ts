import { Module } from "@nestjs/common";
import { ProductsController } from "./products.controller";
import { CheckoutController } from "./checkout.controller";
import { PrismaService } from "./prisma.service";

@Module({controllers:[ProductsController,CheckoutController],providers:[PrismaService]})
export class AppModule {}
