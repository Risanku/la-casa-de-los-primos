import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { rateLimit } from "express-rate-limit";
import { join } from "path";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const trustedProxies = process.env.TRUSTED_PROXY_ADDRESSES
    ?.split(",").map(address => address.trim()).filter(Boolean);

  const prefix = "api";
  app.setGlobalPrefix(prefix);
  app.set("trust proxy", trustedProxies?.length ? trustedProxies : false);
  app.enableCors({ origin: process.env.PUBLIC_SITE_URL || "http://localhost:3000" });

  const express = app.getHttpAdapter().getInstance();
  express.post(`/${prefix}/auth/login`, rateLimit({
    windowMs: 15 * 60_000,
    limit: 8,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { statusCode: 429, message: "Demasiados intentos de ingreso. Probá de nuevo más tarde." },
  }));
  express.post(`/${prefix}/checkout/quote`, rateLimit({
    windowMs: 60_000,
    limit: 60,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { statusCode: 429, message: "Demasiadas consultas de precio. Probá de nuevo en un momento." },
  }));

  app.useStaticAssets(join(process.cwd(), "uploads"), { prefix: "/uploads/" });
  await app.listen(process.env.PORT || 4000);
}

bootstrap();
