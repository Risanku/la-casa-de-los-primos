import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "../components/cart-context";
import PublicShell from "../components/public-shell";

export const metadata: Metadata = {
  title: "La Casa de los Primos | Tienda, hotel y guardería canina",
  description: "Tienda de productos para perros, hotel y guardería canina en un entorno amplio y familiar en Montevideo.",
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {

  const whatsapp =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    "59899000000";

  const instagram =
    process.env.NEXT_PUBLIC_INSTAGRAM_URL || "#";

  return (
    <html lang="es">
      <body>
        <CartProvider>
          <PublicShell
            whatsapp={whatsapp}
            instagram={instagram}
          >
            {children}
          </PublicShell>
        </CartProvider>
      </body>
    </html>
  );
}
