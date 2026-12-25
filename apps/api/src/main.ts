import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { rateLimit } from "express-rate-limit";
import { join } from "path";
import { AppModule } from "./app.module";
import { CHECKOUT_WINDOW_MS, CHECKOUT_REQUEST_LIMIT } from "./checkout-policy";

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

  // Solo la confirmación de pedidos, sin afectar la cotización ni el webhook.
  express.post(`/${prefix}/checkout`, rateLimit({
    windowMs: CHECKOUT_WINDOW_MS,
    limit: CHECKOUT_REQUEST_LIMIT,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { statusCode: 429, message: "Demasiados intentos de pedido. Probá nuevamente en unos minutos o consultá por WhatsApp." },
  }));

  // Invalid or replayed webhooks are also bounded; Mercado Pago retries non-2xx.
  express.post(`/${prefix}/checkout/webhook`, rateLimit({
    windowMs: 60_000, limit: 120, standardHeaders: "draft-8", legacyHeaders: false
  }));

  app.useStaticAssets(join(process.cwd(), "uploads"), { prefix: "/uploads/" });
  await app.listen(process.env.PORT || 4000);
}

bootstrap();

