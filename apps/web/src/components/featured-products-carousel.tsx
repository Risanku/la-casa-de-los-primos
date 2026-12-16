"use client";

import Link from "next/link";
import { useCart } from "./cart-context";
import {
  publicPrice,
  transferPrice,
  formatPrice
} from "./pricing";
import { ArrowLeft, ArrowRight, PackageOpen, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Product = { id: string; name: string; description?: string | null; imageUrl?: string | null; price: number | string; stock: number; featured?: boolean };
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";


export default function FeaturedProductsCarousel() {
  const { cart, add } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${apiUrl}/products`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error("No se pudo cargar el catálogo"); return response.json(); })
      .then((data: Product[]) => setProducts(data.filter((product) => product.stock > 0)))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const visible = useMemo(() => !products.length ? [] : Array.from({ length: Math.min(4, products.length) }, (_, index) => products[(active + index) % products.length]), [active, products]);
  useEffect(() => { if (products.length < 2) return; const timer = window.setInterval(() => setActive((current) => (current + 1) % products.length), 4500); return () => window.clearInterval(timer); }, [products.length]);
  const move = (direction: number) => { if (products.length) setActive((current) => (current + direction + products.length) % products.length); };

  return <section id="productos-destacados" className="public-featured bg-[#e9e1ca] py-20"><div className="container">
    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><span className="eyebrow">Productos destacados</span><h2 className="display mt-3 text-4xl font-bold md:text-6xl">Elegidos para consentirlos</h2><p className="mt-4 max-w-2xl leading-7 text-black/60">Mirá algunos productos de la tienda. El catálogo se actualiza automáticamente cuando se cargan o editan desde administración.</p></div><div className="featured-controls flex items-center gap-2"><button type="button" onClick={() => move(-1)} className="grid size-11 place-items-center rounded-full border border-black/15 bg-white" aria-label="Productos anteriores"><ArrowLeft size={19}/></button><button type="button" onClick={() => move(1)} className="grid size-11 place-items-center rounded-full border border-black/15 bg-white" aria-label="Productos siguientes"><ArrowRight size={19}/></button><Link href="/tienda" className="button ml-2 bg-[#303216] text-white">Ver tienda <ShoppingBag size={18}/></Link></div></div>
    {loading ? <div className="product-grid mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{[0,1,2,3].map((item) => <div key={item} className="product-skeleton h-[390px] animate-pulse rounded-[2rem] bg-white/65"/>)}</div> : visible.length ? <div className="product-grid mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{visible.map((product) => <article key={product.id} className="product-card overflow-hidden rounded-[2rem] bg-white shadow-soft"><div className="product-image relative aspect-square bg-[#ded1ae]">{product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover"/> : <div className="grid h-full place-items-center text-[#77772f]"><PackageOpen size={54}/></div>}</div><div className="product-content p-6"><h3 className="min-h-14 text-xl font-black">{product.name}</h3><div className="mt-4">
      <strong className="block text-2xl text-[#77772f]">
        {formatPrice(publicPrice(product.price))}
      </strong>
      <span className="mt-1 block text-xs font-bold text-[#77772f]">
        10% OFF con transferencia
      </span>
      <span className="mt-1 block text-sm text-black/65">
        Pagás <b>{formatPrice(transferPrice(publicPrice(product.price)))}</b>
      </span>
    </div><button
      type="button"
      onClick={()=>add(product)}
      disabled={(cart.find(x=>x.id===product.id)?.quantity ?? 0)>=product.stock}
      className="button mt-5 w-full bg-[#77772f] text-white disabled:opacity-40"
    >
      <ShoppingBag size={17}/>
      {(cart.find(x=>x.id===product.id)?.quantity ?? 0)>=product.stock
        ? "Stock maximo"
        : <><span className="sm:hidden">Agregar</span><span className="hidden sm:inline">Agregar al carrito</span></>}
    </button></div></article>)}</div> : <div className="mt-10 rounded-[2rem] border border-black/10 bg-white/60 p-10 text-center"><PackageOpen className="mx-auto text-[#77772f]" size={42}/><p className="mt-4 font-bold">Los productos cargados desde administración aparecerán acá.</p></div>}
  </div></section>;
}
