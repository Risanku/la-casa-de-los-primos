import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const products = [
    { name: "Premios naturales", slug: "premios-naturales", description: "Snacks ricos y prácticos para premiar a tu compañero.", price: 290, stock: 20, featured: true },
    { name: "Juguete interactivo", slug: "juguete-interactivo", description: "Estimulación, juego y entretenimiento en casa.", price: 690, stock: 12, featured: true },
    { name: "Correa de paseo", slug: "correa-de-paseo", description: "Cómoda y resistente para los paseos de todos los días.", price: 890, stock: 8, featured: true }
  ];

  for (const product of products) {
    await prisma.product.upsert({ where: { slug: product.slug }, update: product, create: product });
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const passwordHash = await hash(password, 12);
    await prisma.user.upsert({
      where: { email },
      update: { name: process.env.ADMIN_NAME || "Administración", passwordHash },
      create: { name: process.env.ADMIN_NAME || "Administración", email, passwordHash },
    });
    console.log(`Administrador creado o actualizado: ${email}`);
  } else {
    console.log("Administrador no creado: configurá ADMIN_EMAIL y ADMIN_PASSWORD en .env");
  }
}

main().finally(() => prisma.$disconnect());
