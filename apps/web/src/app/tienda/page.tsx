"use client";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useCart } from "../../components/cart-context";
import {
  publicPrice,
  transferPrice,
  formatPrice
} from "../../components/pricing";
import { useEffect, useState } from "react";

type Product = { id:string; name:string; description:string; imageUrl?:string|null; price:number; stock:number };

const apiUrl=process.env.NEXT_PUBLIC_API_URL||"http://localhost:4000/api";

export default function StorePage(){
  const { cart, add, count } = useCart();
  const [products,setProducts]=useState<Product[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);

  useEffect(()=>{
    const controller = new AbortController();
    fetch(`${apiUrl}/products`, {signal:controller.signal})
      .then(r=>{
        if(!r.ok) throw new Error("Error de catalogo");
        return r.json();
      })
      .then(data=>setProducts(data.map(
        (p:Product)=>({...p,price:Number(p.price)})
      )))
      .catch(e=>{
        if(e.name!=="AbortError") setError(true);
      })
      .finally(()=>setLoading(false));
    return ()=>controller.abort();
  },[]);

  return <main className="container py-16 public-store"><div className="store-heading flex items-end justify-between gap-4"><div><span className="font-black uppercase tracking-[.2em] text-[#77772f]">Tienda</span><h1 className="display mt-3 text-6xl font-bold">Para consentirlos</h1></div><Link href="/carrito" className="button bg-[#303216] text-white"><ShoppingBag size={19}/> Carrito ({count})</Link></div>
  {error?<p className="mt-12 text-red-700">No se pudo cargar el catalogo.</p>:loading?<p className="mt-12 text-black/50">Cargando productos...</p>:<div className="product-grid mt-12 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">{products.map(p=><article key={p.id} className="product-card overflow-hidden rounded-[2rem] bg-white shadow-soft"><div className="product-image relative grid aspect-square place-items-center overflow-hidden bg-[#ded1ae] text-7xl">{p.imageUrl?<img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover"/>:"🐾"}</div><div className="product-content p-7"><h2 className="text-2xl font-black">{p.name}</h2><p className="product-description mt-2 min-h-12 text-black/55">{p.description}</p><div className="product-actions mt-6 flex flex-wrap items-center justify-between gap-4"><div className="min-w-0">
      <strong className="block text-2xl text-[#77772f]">
        {formatPrice(publicPrice(p.price))}
      </strong>
      <span className="mt-1 block text-xs font-bold text-[#77772f]">
        10% OFF con transferencia
      </span>
      <span className="mt-1 block text-sm text-black/65">
        Pagás <b>{formatPrice(transferPrice(publicPrice(p.price)))}</b>
      </span>
    </div><button onClick={()=>add(p)} disabled={p.stock<=0 || (cart.find(x=>x.id===p.id)?.quantity ?? 0)>=p.stock} className="button bg-[#77772f] text-white disabled:opacity-40">{p.stock<=0?"Sin stock":(cart.find(x=>x.id===p.id)?.quantity ?? 0)>=p.stock?"Stock maximo":"Agregar"}</button></div></div></article>)}</div>}
  </main>;
}
