"use client";

import AdminOrders from "../../components/admin-orders";
import AdminProfile from "../../components/admin-profile";
import AdminHeader from "../../components/admin-header";
import { ImagePlus, PackagePlus, Pencil, X } from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  publicPrice,
  transferPrice,
  formatPrice
} from "../../components/pricing";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
type Product = { id: string; name: string; description?: string | null; imageUrl?: string | null; price: string | number; stock: number; active: boolean; featured: boolean; sku?: string | null; size?: string | null; color?: string | null; cost?: string | number | null;
  group?: { name: string; brand: {name:string}; category: {name:string} } | null };
type ProductForm = { name: string; description: string; price: string; stock: string; active: boolean; featured: boolean;
  sku: string; size: string; color: string; cost: string; categoryName: string; brandName: string };
const emptyForm: ProductForm = { name: "", description: "", price: "", stock: "0", active: true, featured: false,
  sku: "", size: "", color: "", cost: "", categoryName: "", brandName: "" };


export default function AdminPage() {
  const [section, setSection] = useState<"products" | "orders">("products");
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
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
  const [image, setImage] = useState<File | null>(null);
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

  const openNew = () => { setEditing(null); setForm(emptyForm); setImage(null); setError(""); setModal(true); };
  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({ name: product.group?.name || product.name, description: product.description || "", price: String(product.price), stock: String(product.stock), active: product.active, featured: product.featured,
      sku: product.sku || "", size: product.size || "", color: product.color || "",
      cost: product.cost == null ? "" : String(product.cost),
      categoryName: product.group?.category.name || "", brandName: product.group?.brand.name || "" });
    setImage(null); setError(""); setModal(true);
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
      if (image) {
        const upload = new window.FormData();
        upload.append("image", image);
        await api(`/products/admin/${product.id}/image`, { method: "POST", body: upload });
      }
      setModal(false); await loadProducts();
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
  const visibleProducts = products.filter(p =>
    (!categoryFilter || p.group?.category.name === categoryFilter) &&
    normalize([p.name,p.sku,p.size,p.color,p.group?.name,p.group?.brand.name,p.group?.category.name].filter(Boolean).join(" ")).includes(normalize(search.trim()))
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
    <section className="mt-8 overflow-hidden rounded-3xl bg-white"><div className="border-b p-6"><h2 className="text-2xl font-black">Catálogo</h2>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <input aria-label="Buscar referencia" placeholder="Buscar nombre, SKU, talle o marca…" value={search} onChange={e => setSearch(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-black/15 px-3 py-2 text-sm"/>
      <select aria-label="Categoría" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="rounded-xl border border-black/15 bg-white px-3 py-2 text-sm">
        <option value="">Todas las categorías</option>{categories.map(c => <option key={c}>{c}</option>)}
      </select>
      <span className="text-sm text-black/55">{visibleProducts.length} referencias</span>
    </div></div><div className="overflow-x-auto"><table className="w-full text-left"><thead className="bg-black/[.03] text-xs uppercase tracking-wider text-black/45"><tr><th className="p-5">Producto / variante</th><th className="p-5">Costo</th><th className="p-5">Precio base</th>
    <th className="p-5">Publicado (+13%)</th>
    <th className="p-5">Transferencia (-10%)</th><th className="p-5">Stock</th><th className="p-5">Estado</th><th className="p-5">Destacado</th><th className="p-5"></th></tr></thead><tbody>{visibleProducts.map((product) => <tr key={product.id} className="border-t"><td className="p-5"><div className="flex items-center gap-3">{product.imageUrl ? <img src={product.imageUrl} alt="" className="size-12 rounded-xl object-cover"/> : <div className="grid size-12 place-items-center rounded-xl bg-[#ded1ae]"><ImagePlus size={20}/></div>}<div className="min-w-[160px]"><strong>{product.name}</strong>
    <span className="block text-xs text-black/55">{[product.group?.brand.name, product.group?.category.name].filter(Boolean).join(" · ")}</span>
    {product.sku && <span className="block text-xs font-mono text-black/60">SKU: {product.sku}</span>}
    </div></div></td><td className="whitespace-nowrap p-5">{product.cost == null ? "—" : formatPrice(Number(product.cost))}</td><td className="whitespace-nowrap p-5">
      {formatPrice(Number(product.price))}
    </td>

    <td className="whitespace-nowrap p-5 font-black">
      {formatPrice(publicPrice(product.price))}
    </td>

    <td className="whitespace-nowrap p-5 font-black text-[#77772f]">
      {formatPrice(transferPrice(publicPrice(product.price)))}
    </td><td className="p-5">{product.stock}</td><td className="p-5"><span className={`rounded-full px-3 py-1 text-sm font-bold ${product.active ? "bg-green-100 text-green-800" : "bg-black/10 text-black/50"}`}>{product.active ? "Activo" : "Oculto"}</span></td><td className="p-5">{product.featured ? "Sí" : "No"}</td><td className="p-5 text-right"><button onClick={() => openEdit(product)} className="inline-flex items-center gap-2 font-bold text-[#77772f]"><Pencil size={16}/> Editar</button></td></tr>)}</tbody></table>{!visibleProducts.length && <p className="p-8 text-center text-black/50">No hay referencias que coincidan.</p>}</div></section>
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

    </div><Field label="Stock"><input required min="0" step="1" type="number" value={form.stock} onChange={(event) => setForm({...form,stock:event.target.value})} className="input"/></Field><Field label="Fotografía"><input type="file" accept="image/*" onChange={(event) => setImage(event.target.files?.[0] || null)} className="input bg-white"/></Field></div><Field label="Descripción"><textarea rows={4} value={form.description} onChange={(event) => setForm({...form,description:event.target.value})} className="input resize-none"/></Field><div className="mt-5 flex flex-wrap gap-6"><label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.active} onChange={(event) => setForm({...form,active:event.target.checked})}/> Visible en la tienda</label><label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.featured} onChange={(event) => setForm({...form,featured:event.target.checked})}/> Producto destacado</label></div><div className="mt-8 flex justify-end gap-3"><button type="button" onClick={() => setModal(false)} className="button border border-black/15 bg-white">Cancelar</button><button disabled={saving} className="button bg-[#77772f] text-white disabled:opacity-50">{saving ? "Guardando..." : "Guardar producto"}</button></div></form></div>}
  </main></>;
}

function Metric({label,value}:{label:string;value:number}) { return <div className="rounded-3xl bg-white p-6"><p className="text-sm font-bold text-black/45">{label}</p><strong className="mt-2 block text-4xl">{value}</strong></div>; }
function Field({label,children}:{label:string;children:React.ReactNode}) { return <label className="mt-5 block text-sm font-bold">{label}{children}</label>; }
