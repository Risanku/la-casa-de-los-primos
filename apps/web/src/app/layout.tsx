import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Instagram, Menu, ShoppingBag } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "La Casa de los Primos | Tienda, hotel y guardería canina",
  description: "Tienda de productos para perros, hotel y guardería canina en un entorno amplio y familiar en Montevideo.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "59899000000";
  return (
    <html lang="es">
      <body>
        <header className="sticky top-0 z-50 border-b border-black/10 bg-[#f7f1df]/95 backdrop-blur">
          <div className="container flex h-20 items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <Image src="/images/logo.webp" alt="La Casa de los Primos" width={58} height={58} className="rounded-full" priority />
              <span className="hidden leading-tight sm:block">
                <strong className="block text-base">LA CASA DE LOS PRIMOS</strong>
                <span className="text-[10px] uppercase tracking-[.22em] text-black/55">Hotel y guardería canina</span>
              </span>
            </Link>
            <nav className="hidden items-center gap-6 text-sm font-bold lg:flex">
              <Link href="/tienda">Tienda</Link>
              <Link href="/#productos-destacados">Destacados</Link>
              <Link href="/#servicios">Hotel y guardería</Link>
              <Link href="/#nosotros">Nosotros</Link>
              <Link href="/#contacto">Contacto</Link>
            </nav>
            <div className="flex items-center gap-1">
              <Link aria-label="Instagram" href={process.env.NEXT_PUBLIC_INSTAGRAM_URL || "#"} className="rounded-full p-3 hover:bg-black/5"><Instagram size={20} /></Link>
              <Link aria-label="Carrito" href="/tienda" className="rounded-full bg-[#77772f] p-3 text-white"><ShoppingBag size={20} /></Link>
              <button className="rounded-full p-3 lg:hidden" aria-label="Menú"><Menu /></button>
            </div>
          </div>
        </header>
        {children}
        <footer className="bg-[#20220f] py-12 text-white/70">
          <div className="container flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3"><Image src="/images/logo.webp" alt="" width={52} height={52} className="rounded-full" /><div><strong className="block text-white">La Casa de los Primos</strong><span className="text-sm">Hotel y guardería canina</span></div></div>
            <p className="text-sm">Zona Ruta Perimetral 102 y Belloni · Montevideo</p>
          </div>
        </footer>
        <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hola, quiero consultar disponibilidad para mi perro.")}`} className="fixed bottom-5 right-5 z-50 rounded-full bg-[#25D366] px-5 py-4 font-black text-white shadow-xl">WhatsApp</a>
      </body>
    </html>
  );
}
