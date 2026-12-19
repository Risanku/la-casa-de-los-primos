import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "../components/cart-context";
import PublicShell from "../components/public-shell";
import { StoreSettingsProvider } from "../components/store-settings";

export const metadata: Metadata = {
  title: "La Casa de los Primos | Tienda, hotel y guardería canina",
  description: "Tienda de productos para perros, hotel y guardería canina en un entorno amplio y familiar en Montevideo.",
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {

  return (
    <html lang="es">
      <body>
        <CartProvider>
          <StoreSettingsProvider>
            <PublicShell>{children}</PublicShell>
          </StoreSettingsProvider>
        </CartProvider>
      </body>
    </html>
  );
}
