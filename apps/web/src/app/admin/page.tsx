"use client";

import AdminOrders from "../../components/admin-orders";
import AdminProfile from "../../components/admin-profile";
import AdminHeader from "../../components/admin-header";
import AdminSettings from "../../components/admin-settings";
import AdminProductGallery, { type PhotoProduct } from "../../components/admin-product-gallery";
import { ImagePlus, PackagePlus, Pencil, X, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  publicPrice,
  transferPrice,
  formatPrice
} from "../../components/pricing";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
type Product = { id: string; name: string; description?: string | null; imageUrl?: string | null; imageUrls?: string[]; price: string | number; stock: number; active: boolean; featured: boolean; sku?: string | null; size?: string | null; color?: string | null; cost?: string | number | null;
  group?: { name: string; brand: {name:string}; category: {name:string} } | null };
type ProductForm = { name: string; description: string; price: string; stock: string; active: boolean; featured: boolean;
  sku: string; size: string; color: string; cost: string; categoryName: string; brandName: string };
const emptyForm: ProductForm = { name: "", description: "", price: "", stock: "0", active: true, featured: false,
  sku: "", size: "", color: "", cost: "", categoryName: "", brandName: "" };


export default function AdminPage() {
  const [section, setSection] = useState<"products" | "orders" | "settings">("products");
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [categoryFilter, setCategoryFilter] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [form, setForm] = useState<ProductForm>(emptyForm);

  const validBase =
    form.price.trim() !== "" &&
    Number.isFinite(Number(form.price)) &&
    Number(form.price) >= 0;

  const previewBase = validBase
    ? Number(form.price)
    : 0;

  const previewPublic = publicPrice(previewBase);
  const previewTransfer = transferPrice(previewPublic);
  const [editing, setEditing] = useState<Product | null>(null);
  const [gallery, setGallery] = useState<PhotoProduct | null>(null);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const logout = useCallback(() => {
    localStorage.removeItem("primos_admin_token");
    setToken(null);
    setProducts([]);
    setSection("products");
    window.location.assign("/");
  }, []);

  const api = useCallback(async (path: string, options: RequestInit = {}) => {
    const response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
    });
    if (response.status === 401) { logout(); throw new Error("La sesión venció. Volvé a ingresar."); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Ocurrió un error");
    return data;
  }, [logout, token]);

  const loadProducts = useCallback(async () => {
    if (!token) return;
    try { setProducts(await api("/products/admin")); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudieron cargar los productos"); }
  }, [api, token]);

  useEffect(() => {
    setToken(localStorage.getItem("primos_admin_token"));
    setReady(true);
  }, []);
  useEffect(() => { loadProducts(); }, [loadProducts]);

  const login = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    try {
      const response = await fetch(`${apiUrl}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "No se pudo iniciar sesión");
      localStorage.setItem("primos_admin_token", data.token);
      setToken(data.token); setPassword("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo iniciar sesión"); }
  };

  const openNew = () => { setEditing(null); setForm(emptyForm); setError(""); setModal(true); };
  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({ name: product.group?.name || product.name, description: product.description || "", price: String(product.price), stock: String(product.stock), active: product.active, featured: product.featured,
      sku: product.sku || "", size: product.size || "", color: product.color || "",
      cost: product.cost == null ? "" : String(product.cost),
      categoryName: product.group?.category.name || "", brandName: product.group?.brand.name || "" });
    setError(""); setModal(true);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (!validBase) {
      setError("Ingresá un precio base válido.");
      return;
    }

    setSaving(true);
    try {
      const product = await api(editing ? `/products/admin/${editing.id}` : "/products/admin", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify({ ...form,
          groupName: form.categoryName.trim() || form.brandName.trim() ? form.name : null,
          price: Number(form.price), stock: Number(form.stock),
          cost: form.cost.trim() === "" ? null : Number(form.cost) }),
      });
      setModal(false);
      await loadProducts();
      if (!editing) setGallery(product);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo guardar"); }
    finally { setSaving(false); }
  };

  const metrics = useMemo(() => ({
    active: products.filter((product) => product.active).length,
    featured: products.filter((product) => product.featured && product.active).length,
    low: products.filter((product) => product.active && product.stock <= 5).length,
  }), [products]);

  const categories = [...new Set(products.map(p => p.group?.category.name || "").filter(Boolean))].sort();
  const brands = [...new Set(products.map(p => p.group?.brand.name || "").filter(Boolean))].sort();
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  const searchTerms = normalize(search.trim())
    .split(/\s+/)
    .filter(Boolean);

  const visibleProducts = products
    .filter(p => {
      const searchable = normalize([
        p.name,
        p.sku,
        p.size,
        p.color,
        p.group?.name,
        p.group?.brand.name,
        p.group?.category.name
      ].filter(Boolean).join(" "));

      return (
        (!categoryFilter || p.group?.category.name === categoryFilter) &&
        searchTerms.every(term => searchable.includes(term))
      );
    })
    .sort((a, b) =>
      Number(b.active) - Number(a.active) ||
      a.name.localeCompare(b.name, "es")
    );

  const totalPages = Math.max(
    1,
    Math.ceil(visibleProducts.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);
  const offset = (currentPage - 1) * PAGE_SIZE;

  const pageProducts = visibleProducts.slice(
    offset,
    offset + PAGE_SIZE
  );

  if (!ready) return null;
  if (!token) return <main className="grid min-h-[75vh] place-items-center bg-[#f2efe5] px-5 py-12"><form onSubmit={login} className="w-full max-w-md rounded-[2rem] bg-white p-8 shadow-soft"><span className="eyebrow">Administración</span><h1 className="display mt-3 text-4xl font-bold">Ingresar al panel</h1><p className="mt-3 text-black/55">Acceso exclusivo para gestionar la tienda.</p>{error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}<label className="mt-7 block text-sm font-bold">Correo</label><input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3" /><label className="mt-5 block text-sm font-bold">Contraseña</label><input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3" /><button className="button mt-7 w-full bg-[#303216] text-white">Iniciar sesión</button></form></main>;

  const adminHeader = (
    <AdminHeader
      section={section}
      onSection={next => {
        setSection(next);
        if (next === "products") {
          void loadProducts();
        }
      }}
      profile={<AdminProfile api={api} onLogout={logout}/>}
    />
  );

  if (section === "settings") {
    return <>{adminHeader}<AdminSettings api={api}/></>;
  }

  if (section === "orders") {
    return (
      <>
        {adminHeader}
        <AdminOrders api={api}/>
      </>
    );
  }

  return <>{adminHeader}<main className="min-h-screen bg-[#f2efe5] py-12"><div className="container">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><span className="eyebrow">Administración</span><h1 className="display mt-2 text-5xl font-bold">Productos</h1></div><div className="flex gap-2"><button onClick={openNew} className="button bg-[#303216] text-white"><PackagePlus size={18}/> Nuevo producto</button></div></div>
    {error && !modal && <p className="mt-6 rounded-xl bg-red-50 p-3 font-bold text-red-700">{error}</p>}
    <div className="mt-10 grid gap-5 md:grid-cols-3"><Metric label="Productos activos" value={metrics.active}/><Metric label="Productos destacados" value={metrics.featured}/><Metric label="Stock bajo (5 o menos)" value={metrics.low}/></div>

    <section className="mt-8 overflow-hidden rounded-3xl bg-white">

      <div className="border-b border-black/10 p-5 sm:p-6">

        <h2 className="text-2xl font-black">Catálogo</h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">

          <label className="flex items-center gap-3 rounded-xl border border-black/15 px-3 py-3">
            <Search size={19} className="shrink-0 text-[#77772f]"/>

            <input
              aria-label="Buscar por código o nombre"
              placeholder="Buscar por código SKU, nombre, marca o talle..."
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full min-w-0 bg-transparent text-sm outline-none"
            />

            {search && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
              >
                <X size={17}/>
              </button>
            )}

          </label>

          <select
            aria-label="Categoría"
            value={categoryFilter}
            onChange={e => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-black/15 bg-white px-3 py-3 text-sm"
          >
            <option value="">Todas las categorías</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>

        </div>

        <p className="mt-3 text-sm text-black/50">
          {visibleProducts.length} referencias encontradas
        </p>

      </div>

      {/* CABECERA DEL LISTADO */}

      <div className="hidden gap-3 bg-[#f7f5ed] px-5 py-4 text-xs font-bold uppercase tracking-wide text-black/50 lg:grid lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_64px_108px_94px]">
        <span>Producto / SKU</span>
        <span>Costo y base</span>
        <span>Precios de venta</span>
        <span>Stock</span>
        <span>Estado</span>
        <span>Acciones</span>
      </div>

      {/* DIEZ PRODUCTOS POR PAGINA */}

      {pageProducts.map(product => (
        <div
          key={product.id}
          className="grid grid-cols-2 items-center gap-3 border-t border-black/10 p-4 text-sm transition hover:bg-[#faf8ef] lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_64px_108px_94px] lg:px-5 lg:py-4"
        >

          {/* PRODUCTO */}

          <div className="col-span-2 min-w-0 lg:col-span-1">

            <strong className="block break-words leading-snug">
              {product.name}
            </strong>

            <span className="mt-1 block text-xs text-black/50">
              {[
                product.group?.brand.name,
                product.group?.category.name
              ].filter(Boolean).join(" · ")}
            </span>

            <span className="mt-1 block break-all font-mono text-xs text-[#77772f]">
              SKU: {product.sku || "Sin código"}
            </span>

          </div>

          {/* COSTO Y PRECIO BASE */}

          <div className="min-w-0 space-y-1 tabular-nums">
            <span className="block text-[11px] text-black/50">
              Costo
            </span>

            <strong className="block">
              {product.cost == null
                ? "—"
                : formatPrice(Number(product.cost))}
            </strong>

            <span className="block text-[11px] text-black/50">
              Precio base
            </span>

            <strong className="block">
              {formatPrice(Number(product.price))}
            </strong>
          </div>

          {/* PRECIOS DE VENTA */}

          <div className="min-w-0 space-y-1 tabular-nums">
            <span className="block text-[11px] text-black/50">
              Publicado
            </span>

            <strong className="block">
              {formatPrice(publicPrice(product.price))}
            </strong>

            <span className="block text-[11px] font-bold text-[#77772f]">
              Transferencia
            </span>

            <strong className="block text-[#77772f]">
              {formatPrice(transferPrice(publicPrice(product.price)))}
            </strong>
          </div>

          {/* STOCK */}

          <div>
            <span className="block text-xs text-black/50 lg:hidden">
              Stock
            </span>

            <span className={
              "font-black " +
              (product.stock <= 0
                ? "text-red-700"
                : product.stock <= 5
                  ? "text-amber-700"
                  : "text-black")
            }>
              {product.stock}
            </span>
          </div>

          {/* ESTADO */}

          <div className="space-y-1">

            <span className={
              "inline-block rounded-full px-3 py-1 text-xs font-bold " +
              (product.active
                ? "bg-green-100 text-green-800"
                : "bg-black/5 text-black/50")
            }>
              {product.active ? "Activo" : "Oculto"}
            </span>

            {product.featured && (
              <span className="block text-[11px] font-bold text-[#77772f]">
                Destacado
              </span>
            )}

          </div>

          {/* EDITAR */}

          <button
            type="button"
            onClick={() => openEdit(product)}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-[#77772f]/25 bg-[#f5f3e5] px-3 py-2.5 text-sm font-bold text-[#52551e] transition hover:bg-[#77772f] hover:text-white lg:col-span-1"
          >
            <Pencil size={15}/>
            Editar
          </button>

        </div>
      ))}

      {!visibleProducts.length && (
        <p className="border-t border-black/10 p-10 text-center text-black/50">
          No se encontraron productos.
        </p>
      )}

      {/* PAGINACION */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/10 p-5">

        <span className="text-sm text-black/60">
          Mostrando {visibleProducts.length ? offset + 1 : 0}
          {" - "}
          {Math.min(offset + PAGE_SIZE, visibleProducts.length)}
          {" de "}
          {visibleProducts.length} referencias
        </span>

        <div className="flex items-center gap-3">

          <button
            type="button"
            aria-label="Página anterior"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
            className="grid size-10 place-items-center rounded-xl border border-black/15 hover:bg-[#f3efe3] disabled:opacity-30"
          >
            <ChevronLeft size={20}/>
          </button>

          <span className="text-sm font-bold">
            {currentPage} de {totalPages}
          </span>

          <button
            type="button"
            aria-label="Página siguiente"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
            className="grid size-10 place-items-center rounded-xl border border-black/15 hover:bg-[#f3efe3] disabled:opacity-30"
          >
            <ChevronRight size={20}/>
          </button>

        </div>

      </div>

    </section>

  </div>
  {modal && <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/50 p-4"><form onSubmit={save} className="my-4 max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-[2rem] bg-[#fffbed] p-5 shadow-2xl sm:p-7"><div className="flex items-center justify-between"><h2 className="text-3xl font-black">{editing ? "Editar producto" : "Nuevo producto"}</h2><button type="button" onClick={() => setModal(false)} className="rounded-full p-2 hover:bg-black/5"><X/></button></div>{error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}<div className="mt-6 grid gap-5 sm:grid-cols-2"><Field label="Nombre del producto"><input required value={form.name} onChange={(event) => setForm({...form,name:event.target.value})} className="input"/></Field>
    <Field label="Código SKU"><input value={form.sku} onChange={e => setForm({...form,sku:e.target.value})} className="input"/></Field>
    <Field label="Categoría"><input list="catalog-categories" value={form.categoryName} onChange={e => setForm({...form,categoryName:e.target.value})} className="input"/><datalist id="catalog-categories">{categories.map(c=><option key={c} value={c}/>)}</datalist></Field>
    <Field label="Marca"><input list="catalog-brands" value={form.brandName} onChange={e => setForm({...form,brandName:e.target.value})} className="input"/><datalist id="catalog-brands">{brands.map(b=><option key={b} value={b}/>)}</datalist></Field>
    <Field label="Talle / presentación"><input value={form.size} onChange={e => setForm({...form,size:e.target.value})} className="input"/></Field>
    <Field label="Color / diseño"><input value={form.color} onChange={e => setForm({...form,color:e.target.value})} className="input"/></Field>
    <Field label="Costo unitario ($)"><input type="number" min="0" step="0.01" value={form.cost} onChange={e => setForm({...form,cost:e.target.value})} className="input"/></Field>
    <p className="self-center text-xs text-black/55">Para agregar una variante, usá el mismo nombre, categoría y marca, y un SKU distinto. Editar esos datos mueve solo esta referencia. El costo es privado.</p><Field label="Precio base ($)">
      <input
        required
        min="0"
        step="0.01"
        type="number"
        value={form.price}
        onChange={(event) =>
          setForm({...form,price:event.target.value})
        }
        className="input"
      />
      <span className="mt-2 block text-xs font-normal text-black/50">
        Ingresá el precio sin el incremento del 13%.
      </span>
    </Field>

    <div className="rounded-2xl border border-[#77772f]/20 bg-[#f7f1df] p-5 sm:col-span-2">

      <h3 className="text-sm font-black uppercase tracking-wider text-[#77772f]">
        Precios calculados automáticamente
      </h3>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">

        <div className="rounded-xl bg-white p-4">
          <span className="block text-xs font-bold text-black/50">
            Precio base
          </span>
          <strong className="mt-2 block text-xl">
            {validBase ? formatPrice(previewBase) : "—"}
          </strong>
        </div>

        <div className="rounded-xl bg-white p-4">
          <span className="block text-xs font-bold text-black/50">
            Publicado (+13%)
          </span>
          <strong className="mt-2 block text-xl text-[#303216]">
            {validBase ? formatPrice(previewPublic) : "—"}
          </strong>
        </div>

        <div className="rounded-xl bg-white p-4">
          <span className="block text-xs font-bold text-[#77772f]">
            Transferencia (-10%)
          </span>
          <strong className="mt-2 block text-xl text-[#77772f]">
            {validBase ? formatPrice(previewTransfer) : "—"}
          </strong>
        </div>

      </div>

      <p className="mt-4 text-xs leading-5 text-black/55">
        El precio publicado incluye el incremento del 13%.
        El descuento por transferencia se aplica sobre ese
        precio al finalizar la compra.
      </p>

    </div><Field label="Stock"><input required min="0" step="1" type="number" value={form.stock} onChange={(event) => setForm({...form,stock:event.target.value})} className="input"/></Field><div className="self-center">
      {editing ? (
        <button
          type="button"
          disabled={saving}
          onClick={() => setGallery(editing)}
          className="button w-full border border-[#77772f]/25 bg-white text-[#77772f] disabled:opacity-40"
        >
          <ImagePlus size={19}/>
          Gestionar fotos ({editing.imageUrls?.length || (editing.imageUrl ? 1 : 0)})
        </button>
      ) : (
        <p className="text-xs text-black/55">
          Después de guardar podrás cargar las fotografías.
        </p>
      )}
    </div></div><Field label="Descripción"><textarea rows={4} value={form.description} onChange={(event) => setForm({...form,description:event.target.value})} className="input resize-none"/></Field><div className="mt-5 flex flex-wrap gap-6"><label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.active} onChange={(event) => setForm({...form,active:event.target.checked})}/> Visible en la tienda</label><label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.featured} onChange={(event) => setForm({...form,featured:event.target.checked})}/> Producto destacado</label></div><div className="mt-8 flex justify-end gap-3"><button type="button" onClick={() => setModal(false)} className="button border border-black/15 bg-white">Cancelar</button><button disabled={saving} className="button bg-[#77772f] text-white disabled:opacity-50">{saving ? "Guardando..." : "Guardar producto"}</button></div></form></div>}
  {gallery && <AdminProductGallery
    key={gallery.id}
    product={gallery}
    api={api}
    onClose={() => setGallery(null)}
    onChange={next => {
      setGallery(next);
      setEditing(current => current?.id === next.id
        ? {
            ...current,
            imageUrl: next.imageUrl,
            imageUrls: next.imageUrls
          }
        : current);
      setProducts(current => current.map(p => p.id === next.id
        ? { ...p, imageUrl: next.imageUrl, imageUrls: next.imageUrls }
        : p));
    }}
  />}
  </main></>;
}

function Metric({label,value}:{label:string;value:number}) { return <div className="rounded-3xl bg-white p-6"><p className="text-sm font-bold text-black/45">{label}</p><strong className="mt-2 block text-4xl">{value}</strong></div>; }
function Field({label,children}:{label:string;children:React.ReactNode}) { return <label className="mt-5 block text-sm font-bold">{label}{children}</label>; }
