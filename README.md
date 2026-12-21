# La Casa de los Primos

Web comercial, tienda y administración para hotel y guardería canina.

## Stack

- Next.js 15, React y Tailwind CSS
- NestJS
- Prisma y PostgreSQL
- Mercado Pago Checkout Pro

## Inicio local

1. Copiar `.env.example` a `.env` y completar los valores. Generar un `JWT_SECRET` propio con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y guardarlo en `.env`.
2. Ejecutar `npm install`.
3. Crear la base PostgreSQL `casa_primos`.
4. Ejecutar `npm run db:generate`, `npm run db:migrate` y `npm run db:seed`.
5. Ejecutar `npm run dev`.

Web: `http://localhost:3000`  
API: `http://localhost:4000/api`

## Alcance MVP

- Landing del hotel y guardería con logo, fotografías reales y conversión a WhatsApp.
- Secciones de servicios, quiénes somos, condiciones, tarifas y galería.
- Catálogo, buscador y carrito persistente.
- Checkout sin cuenta de cliente.
- Envío o retiro en el local.
- Mercado Pago Checkout Pro y webhook de confirmación.
- Panel para productos y pedidos.

Las fotografías y el logo ya están incorporados. Antes de producción hay que confirmar WhatsApp, Instagram, tarifas vigentes, datos de contacto, productos, reglas de envío, credenciales de Mercado Pago y usuario administrador.
