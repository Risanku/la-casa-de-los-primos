"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, PackageOpen, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Product = {
  id: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  price: number | string;
  stock: number;
  featured?: boolean;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const money = new Intl.NumberFormat("es-UY", {
  style: "currency",
  currency: "UYU",
  maximumFractionDigits: 0,
});

export default function FeaturedProductsCarousel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${apiUrl}/products`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("No se pudo cargar el catálogo");
        return response.json();
      })
      .then((data: Product[]) => setProducts(data.filter((product) => product.stock > 0)))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  const visible = useMemo(() => {
    if (!products.length) return [];
    return Array.from(
      { length: Math.min(4, products.length) },
      (_, index) => products[(active + index) % products.length],
    );
  }, [active, products]);

  useEffect(() => {
    if (products.length < 2) return;
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % products.length),
      4500,
    );
    return () => window.clearInterval(timer);
  }, [products.length]);

  const move = (direction: number) => {
    if (!products.length) return;
    setActive((current) => (current + direction + products.length) % products.length);
  };

  return (
    <section id="productos-destacados" className="bg-[#e9e1ca] py-20">
      <div className="container">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="eyebrow">Productos destacados</span>
            <h2 className="display mt-3 text-4xl font-bold md:text-6xl">
              Elegidos para consentirlos
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-black/60">
              Mirá algunos productos de la tienda. El catálogo se actualiza automáticamente
              cuando se cargan o editan desde administración.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => move(-1)} className="grid size-11 place-items-center rounded-full border border-black/15 bg-white" aria-label="Productos anteriores">
              <ArrowLeft size={19} />
            </button>
            <button type="button" onClick={() => move(1)} className="grid size-11 place-items-center rounded-full border border-black/15 bg-white" aria-label="Productos siguientes">
              <ArrowRight size={19} />
            </button>
            <Link href="/tienda" className="button ml-2 bg-[#303216] text-white">
              Ver tienda <ShoppingBag size={18} />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-[390px] animate-pulse rounded-[2rem] bg-white/65" />
            ))}
          </div>
        ) : visible.length ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((product) => (
              <article key={product.id} className="overflow-hidden rounded-[2rem] bg-white shadow-soft">
                <div className="relative aspect-square bg-[#ded1ae]">
                  {product.imageUrl ? (
                    <Image src={product.imageUrl} alt={product.name} fill className="object-cover" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" />
                  ) : (
                    <div className="grid h-full place-items-center text-[#77772f]"><PackageOpen size={54} /></div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="min-h-14 text-xl font-black">{product.name}</h3>
                  <strong className="mt-4 block text-2xl text-[#77772f]">
                    {money.format(Number(product.price))}
                  </strong>
                  <Link href="/tienda" className="mt-5 inline-flex items-center gap-2 font-black text-[#303216]">
                    Ver producto <ArrowRight size={17} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-[2rem] border border-black/10 bg-white/60 p-10 text-center">
            <PackageOpen className="mx-auto text-[#77772f]" size={42} />
            <p className="mt-4 font-bold">Los productos cargados desde administración aparecerán acá.</p>
          </div>
        )}
      </div>
    </section>
  );
}
