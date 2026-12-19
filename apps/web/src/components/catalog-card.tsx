"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BedDouble, Bone, Cat, Dog, PackageOpen, ShoppingBag, Sparkles, Utensils } from "lucide-react";
import { useCart, type CartProduct } from "./cart-context";
import { publicPrice, transferPrice, formatPrice } from "./pricing";

export type CatalogProduct = CartProduct & {
  imageUrls?: string[];
  sku?: string | null;
  size?: string | null;
  color?: string | null;
  featured?: boolean;
  group?: {
    id: string;
    name: string;
    category: { name: string };
    brand: { name: string };
  } | null;
};

export type CatalogGroup = {
  id: string;
  name: string;
  brand: string;
  category: string;
  featured: boolean;
  variants: CatalogProduct[];
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const sizeOrder = ["XS", "S", "M", "L", "XL", "XXL", "Único"];

export function useCatalog() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl + "/products", { signal: controller.signal, cache: "no-store" })
      .then(response => {
        if (!response.ok) throw new Error("No se pudo cargar el catálogo");
        return response.json();
      })
      .then((rows: CatalogProduct[]) => {
        if (!controller.signal.aborted) setProducts(rows);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  return { products, loading, error };
}

export function groupProducts(products: CatalogProduct[]): CatalogGroup[] {
  const groups = new Map<string, CatalogGroup>();
  for (const product of products) {
    const id = product.group ? "group:" + product.group.id : "product:" + product.id;
    let group = groups.get(id);
    if (!group) {
      group = {
        id, name: product.group?.name || product.name,
        brand: product.group?.brand.name || "",
        category: product.group?.category.name || "Otros",
        featured: false, variants: []
      };
      groups.set(id, group);
    }
    group.variants.push(product);
    group.featured ||= Boolean(product.featured);
  }
  for (const group of groups.values()) {
    group.variants.sort((a,b) => {
      const rank = (s?: string | null) => {
        const i = sizeOrder.indexOf(s || "");
        return i < 0 ? 99 : i;
      };
      return rank(a.size) - rank(b.size) ||
        (a.size || "").localeCompare(b.size || "", "es") ||
        (a.color || "").localeCompare(b.color || "", "es");
    });
  }
  return Array.from(groups.values()).sort((a,b) =>
    Number(b.featured) - Number(a.featured) ||
    a.name.localeCompare(b.name, "es")
  );
}

export function variantLabel(variant: CatalogProduct) {
  return [variant.size, variant.color].filter(Boolean).join(" · ") || variant.name;
}

export function catalogHref(variant: CatalogProduct) {
  return "/tienda/producto/" + encodeURIComponent(variant.id);
}

function ownPhotos(variant: CatalogProduct): string[] {
  return [...new Set([variant.imageUrl, ...(variant.imageUrls || [])]
    .filter((url): url is string => !!url))];
}

export function catalogPhotos(group: CatalogGroup, variant: CatalogProduct): string[] {
  const photos = ownPhotos(variant);
  if (photos.length) return photos;

  // Si falta la galería, solo se comparte con otra talla del mismo color.
  const fallback = group.variants.find(v =>
    v.id !== variant.id && v.color === variant.color && ownPhotos(v).length > 0
  );
  return fallback ? ownPhotos(fallback) : [];
}

export function catalogImage(group: CatalogGroup, variant: CatalogProduct) {
  return catalogPhotos(group, variant)[0] || null;
}

const categoryIcons = {
  Paseo: Dog, Camas: BedDouble, Comederos: Utensils,
  Juguetes: Bone, Gatos: Cat, Cuidado: Sparkles
};

export function CatalogCard({ group, featured = false }: { group: CatalogGroup; featured?: boolean }) {
  const { cart, add, ready } = useCart();
  const [chosen, setChosen] = useState("");
  const selected = group.variants.find(v => v.id === chosen)
    || group.variants.find(v => v.stock > 0) || group.variants[0];
  if (!selected) return null;
  const remaining = Math.max(0, selected.stock - (cart.find(line => line.id === selected.id)?.quantity || 0));
  const price = publicPrice(selected.price);
  // Solo reutilizamos fotos de otra talla cuando el color coincide.
  const image = catalogImage(group, selected);
  const Icon = categoryIcons[group.category as keyof typeof categoryIcons] || PackageOpen;
  const Heading = featured ? "h3" : "h2";
  return (
    <article className="product-card flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-soft">
      <Link
        href={catalogHref(selected)}
        prefetch={false}
        aria-label={"Ver " + group.name}
        className="product-image relative block aspect-square overflow-hidden bg-white"
      >
        {image ? <img src={image} alt={selected.name} loading="lazy" className="h-full w-full object-contain p-3"/> :
          <div className="grid h-full place-items-center bg-[#f3efe3] text-[#77772f]">
            <div className="flex flex-col items-center gap-2">
              <Icon className="size-10 sm:size-16" strokeWidth={1.2}/>
              <span className="text-xs text-black/50">Sin foto</span>
            </div>
          </div>}
      </Link>
      <div className="product-content flex min-w-0 flex-1 flex-col p-3 sm:p-5">
        {group.brand && <span className="text-[11px] font-semibold uppercase tracking-wide text-[#77772f]">{group.brand}</span>}
        <Heading className="mt-1 min-h-[2.5em] break-words text-sm font-black leading-tight sm:text-xl"><Link
          href={catalogHref(selected)}
          prefetch={false}
          className="transition hover:text-[#77772f]"
        >
          {group.name}
        </Link></Heading>
        {group.variants.length > 1 ? (
          <label className="mt-2 block min-w-0 text-xs font-bold text-black/65">
            Talle / modelo
            <select aria-label={"Variante de " + group.name} value={selected.id}
              onChange={event => setChosen(event.target.value)}
              className="mt-1 w-full min-w-0 rounded-lg border border-black/15 bg-white px-2 py-2.5 text-xs font-normal sm:text-sm">
              {group.variants.map(v => <option key={v.id} value={v.id}>{variantLabel(v)}{v.stock <= 0 ? " (agotado)" : ""}</option>)}
            </select>
          </label>
        ) : (selected.size || selected.color) ? (
          <span className="mt-2 text-xs text-black/55">{variantLabel(selected)}</span>
        ) : null}
        {selected.description && !featured && <p className="product-description mt-2 text-xs text-black/60">{selected.description}</p>}
        <div className="mt-auto pt-3">
          <span className="block text-xs text-black/55">{selected.stock > 0 ? "Disponible" : "Agotado"}</span>
          <strong className="mt-1 block text-xl text-[#303216] sm:text-2xl">{formatPrice(price)}</strong>
          <span className="mt-1 block break-words text-[11px] font-bold text-[#77772f] sm:text-xs">10% OFF por transferencia</span>
          <span className="block break-words text-xs text-black/65">{formatPrice(transferPrice(price))}</span>
          <button type="button" disabled={!ready || remaining <= 0}
            onClick={() => add({ id: selected.id, name: selected.name, description: selected.description, imageUrl: image || null, price: selected.price, stock: selected.stock })}
            className="button mt-3 w-full bg-[#77772f] text-white disabled:opacity-45">
            <ShoppingBag size={16}/>
            {!ready ? "Cargando…" : selected.stock <= 0 ? "Sin stock" : remaining <= 0 ? "Stock máximo" : "Agregar"}
          </button>
        </div>
      </div>
    </article>
  );
}
