"use client";

import { ShoppingBag, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "../../components/cart-context";
import { CatalogCard, groupProducts, useCatalog } from "../../components/catalog-card";

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function StorePage() {
  const { count } = useCart();
  const { products, loading, error } = useCatalog();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const groups = useMemo(() => groupProducts(products), [products]);
  const categories = [...new Set(groups.map(g => g.category))].sort((a,b) => a.localeCompare(b,"es"));
  const brands = [...new Set(groups.map(g => g.brand).filter(Boolean))].sort((a,b) => a.localeCompare(b,"es"));
  const query = normalize(search.trim());
  const visible = groups.filter(g =>
    (!category || g.category === category) &&
    (!brand || g.brand === brand) &&
    (!query || normalize([g.name, g.brand, g.category, ...g.variants.flatMap(p => [p.name,p.sku,p.size,p.color])].filter(Boolean).join(" ")).includes(query))
  );

  return <main className="container public-store py-12 sm:py-16">
    <div className="store-heading flex items-end justify-between gap-4">
      <div><span className="eyebrow">Tienda</span><h1 className="display mt-2 text-5xl font-bold sm:text-6xl">Para consentirlos</h1></div>
      <Link href="/carrito" className="button bg-[#3f4a22] text-white"><ShoppingBag size={19}/> Carrito ({count})</Link>
    </div>
    <div className="mt-6 rounded-2xl border border-black/10 bg-white p-3 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <label className="flex min-w-0 items-center gap-2 rounded-xl border border-black/15 px-3 py-2.5">
          <Search size={19} className="shrink-0 text-[#606b35]"/>
          <input aria-label="Buscar productos" placeholder="Buscar productos..." value={search} onChange={e => setSearch(e.target.value)} className="w-full min-w-0 bg-transparent text-sm outline-none"/>
        </label>
        <select aria-label="Filtrar por marca" value={brand} onChange={e => setBrand(e.target.value)} className="w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm">
          <option value="">Todas las marcas</option>
          {brands.map(b => <option key={b}>{b}</option>)}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" aria-label="Categorías">
        {["", ...categories].map(c => <button key={c || "all"} aria-pressed={category === c}
          onClick={() => setCategory(c)} type="button"
          className={"rounded-full px-3 py-2 text-xs font-bold sm:px-4 sm:text-sm " + (category === c ? "bg-[#3f4a22] text-white" : "bg-[#f6f1e5] text-[#3f4a22]")}>
          {c || "Todos"}
        </button>)}
      </div>
    </div>
    {error ? <p className="mt-6 text-red-700">No se pudo cargar el catálogo.</p> :
      loading ? <p className="mt-6 text-black/55">Cargando productos…</p> :
      <>
        <div className="mt-5 flex items-center justify-between gap-3 text-sm text-black/60">
          <span>{visible.length} productos</span>
          {(category || brand || search) && <button type="button" className="font-bold text-[#606b35]" onClick={() => {setCategory("");setBrand("");setSearch("");}}>Limpiar filtros</button>}
        </div>
        {visible.length ? <div className="product-grid mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4">
          {visible.map(group => <CatalogCard key={group.id} group={group}/>)}
        </div> : <p className="mt-6 rounded-2xl bg-white p-6 text-center text-black/60">No encontramos productos con esos filtros.</p>}
      </>}
  </main>;
}
