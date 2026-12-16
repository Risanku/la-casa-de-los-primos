"use client";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Product = { id:string; name:string; description:string; imageUrl?:string|null; price:number; stock:number };
type CartLine = Product & { quantity:number };
const apiUrl=process.env.NEXT_PUBLIC_API_URL||"http://localhost:4000/api";

export default function StorePage(){
  const [cart,setCart]=useState<CartLine[]>([]); const [open,setOpen]=useState(false);
  const [products,setProducts]=useState<Product[]>([]); const [loading,setLoading]=useState(true);
  useEffect(()=>{const saved=localStorage.getItem("primos_cart"); if(saved)setCart(JSON.parse(saved));},[]);
  useEffect(()=>{localStorage.setItem("primos_cart",JSON.stringify(cart));},[cart]);
  useEffect(()=>{fetch(`${apiUrl}/products`).then(r=>r.json()).then(data=>setProducts(data.map((p:Product)=>({...p,price:Number(p.price)})))).finally(()=>setLoading(false));},[]);
  const total=useMemo(()=>cart.reduce((sum,p)=>sum+p.price*p.quantity,0),[cart]);
  const add=(p:Product)=>setCart(current=>{const found=current.find(x=>x.id===p.id); return found?current.map(x=>x.id===p.id?{...x,quantity:Math.min(x.quantity+1,x.stock)}:x):[...current,{...p,quantity:1}]});
  const change=(id:string,delta:number)=>setCart(c=>c.map(x=>x.id===id?{...x,quantity:x.quantity+delta}:x).filter(x=>x.quantity>0));
  return <main className="container py-16"><div className="flex items-end justify-between gap-4"><div><span className="font-black uppercase tracking-[.2em] text-[#77772f]">Tienda</span><h1 className="display mt-3 text-6xl font-bold">Para consentirlos</h1></div><button onClick={()=>setOpen(true)} className="button bg-[#303216] text-white"><ShoppingBag size={19}/> Carrito ({cart.reduce((s,x)=>s+x.quantity,0)})</button></div>
  {loading?<p className="mt-12 text-black/50">Cargando productos...</p>:<div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{products.map(p=><article key={p.id} className="overflow-hidden rounded-[2rem] bg-white shadow-soft"><div className="relative grid aspect-square place-items-center overflow-hidden bg-[#ded1ae] text-7xl">{p.imageUrl?<img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover"/>:"🐾"}</div><div className="p-7"><h2 className="text-2xl font-black">{p.name}</h2><p className="mt-2 min-h-12 text-black/55">{p.description}</p><div className="mt-6 flex items-center justify-between"><strong className="text-2xl">$ {p.price}</strong><button onClick={()=>add(p)} disabled={!p.stock} className="button bg-[#77772f] text-white disabled:opacity-40">{p.stock?"Agregar":"Sin stock"}</button></div></div></article>)}</div>}
  {open&&<div className="fixed inset-0 z-[60] bg-black/45" onClick={()=>setOpen(false)}><aside className="ml-auto flex h-full w-full max-w-md flex-col bg-[#fffbed] p-6" onClick={e=>e.stopPropagation()}><div className="flex items-center justify-between"><h2 className="text-3xl font-black">Tu carrito</h2><button onClick={()=>setOpen(false)} className="text-2xl">×</button></div><div className="mt-8 flex-1 space-y-4 overflow-auto">{cart.length===0&&<p className="text-black/50">Todavía no agregaste productos.</p>}{cart.map(x=><div key={x.id} className="rounded-2xl bg-white p-4"><div className="flex justify-between gap-3"><div><strong>{x.name}</strong><p className="mt-1">$ {x.price*x.quantity}</p></div><button onClick={()=>setCart(c=>c.filter(i=>i.id!==x.id))}><Trash2 size={18}/></button></div><div className="mt-3 flex items-center gap-3"><button onClick={()=>change(x.id,-1)} className="rounded-full border p-1"><Minus size={16}/></button><b>{x.quantity}</b><button onClick={()=>change(x.id,1)} className="rounded-full border p-1"><Plus size={16}/></button></div></div>)}</div><div className="border-t pt-5"><div className="flex justify-between text-xl font-black"><span>Total</span><span>$ {total}</span></div><button disabled={!cart.length} className="button mt-5 w-full bg-[#77772f] text-white disabled:opacity-40">Continuar compra</button><p className="mt-3 text-center text-xs text-black/45">En el siguiente paso elegís envío o retiro y pagás con Mercado Pago.</p></div></aside></div>}
  </main>;
}
