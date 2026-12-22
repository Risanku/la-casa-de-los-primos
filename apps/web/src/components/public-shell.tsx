"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Instagram, Menu, X, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { CartButton } from "./cart-context";
import { useStoreSettings, whatsappLink } from "./store-settings";

export default function PublicShell({
  children
}: {
  children: React.ReactNode;
}) {

  const pathname = usePathname();
  const { settings } = useStoreSettings();
  const instagram = settings.instagramUrl;
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const isAdmin =
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
        <header className="public-header sticky top-0 z-50 border-b border-black/10 bg-[#f6f1e5]/95 backdrop-blur">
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
              <Link href="/#tarifas">Tarifas</Link>
              <Link href="/#contacto">Contacto</Link>
            </nav>
            <div className="flex items-center gap-1">
              <Link aria-label="Instagram" href={instagram} className="hidden rounded-full p-3 hover:bg-black/5 lg:block"><Instagram size={20} /></Link>
              <CartButton />
              <button
                type="button"
                onClick={() => setMenuOpen(value => !value)}
                className="rounded-full p-3 lg:hidden"
                aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
                aria-expanded={menuOpen}
                aria-controls="mobile-navigation"
              >
                {menuOpen ? <X/> : <Menu/>}
              </button>
            </div>
          </div>
          {menuOpen && (
            <nav
              id="mobile-navigation"
              aria-label="Navegación móvil"
              className="border-t border-black/10 bg-[#f6f1e5] lg:hidden"
            >
              <div className="container grid gap-1 py-3">
                {[
                  { label: "Inicio", href: "/" },
                  { label: "Tienda", href: "/tienda" },
                  { label: "Destacados", href: "/#productos-destacados" },
                  { label: "Hotel y guardería", href: "/#servicios" },
                  { label: "Nosotros", href: "/#nosotros" },
                  { label: "Tarifas", href: "/#tarifas" },
                  { label: "Contacto", href: "/#contacto" },
                  { label: "Instagram", href: instagram }
                ].map(item => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-4 py-3 text-sm font-bold hover:bg-black/5"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </nav>
          )}
        </header>
        {children}
        <footer className="public-footer bg-[#252c19] py-12 text-white/70">
          <div className="container flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3"><Image src="/images/logo.webp" alt="" width={52} height={52} className="rounded-full" /><div><strong className="block text-white">La Casa de los Primos</strong><span className="text-sm">Hotel y guardería canina</span></div></div>
            <div className="space-y-1 text-sm">
              {settings.pickupAddress && <p>{settings.pickupAddress}</p>}
              {settings.contactEmail && <a className="block hover:text-white" href={"mailto:" + settings.contactEmail}>{settings.contactEmail}</a>}
            </div>
          </div>
        </footer>
        <a href={whatsappLink(settings.whatsappNumber, "Hola, quiero consultar disponibilidad para mi perro.")} aria-label="Consultar por WhatsApp"
          className="public-whatsapp fixed bottom-5 right-5 z-50 rounded-full bg-[#25D366] px-5 py-4 font-black text-white shadow-xl">
          <MessageCircle className="sm:hidden" size={25}/>
          <span className="hidden sm:inline">WhatsApp</span>
        </a>

    </>
  );
}
