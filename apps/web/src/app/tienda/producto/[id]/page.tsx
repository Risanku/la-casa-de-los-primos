"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";

import {
  ArrowLeft,
  ShoppingBag,
  Minus,
  Plus,
  PackageOpen,
  ZoomIn,
  X,
  CheckCircle2
} from "lucide-react";

import {
  CatalogCard,
  groupProducts,
  useCatalog,
  variantLabel,
  catalogImage,
  catalogPhotos,
  type CatalogGroup
} from "../../../../components/catalog-card";

import {
  publicPrice,
  transferPrice,
  formatPrice
} from "../../../../components/pricing";

import {
  useCart
} from "../../../../components/cart-context";

export default function ProductPage() {

  const { id } = useParams<{ id: string }>();

  const { products, loading, error } = useCatalog();

  const groups = useMemo(
    () => groupProducts(products),
    [products]
  );

  const group = groups.find(g =>
    g.variants.some(v => v.id === id)
  );

  return (
    <main className="container py-6 sm:py-12">

      <Link
        href="/tienda"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#77772f]"
      >
        <ArrowLeft size={17}/>
        Volver a la tienda
      </Link>

      {loading ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-3xl bg-white/70"/>
          <div className="min-h-80 animate-pulse rounded-3xl bg-white/70"/>
        </div>
      ) : error ? (
        <p className="mt-8 text-red-700">
          No se pudo cargar el producto.
        </p>
      ) : !group ? (
        <div className="mt-8 rounded-3xl bg-white p-8 text-center">
          <PackageOpen
            className="mx-auto text-[#77772f]"
            size={48}
          />
          <h1 className="mt-4 text-2xl font-black">
            Producto no disponible
          </h1>
          <Link
            href="/tienda"
            className="button mt-6 bg-[#303216] text-white"
          >
            Ver productos
          </Link>
        </div>
      ) : (
        <>
          <ProductDetail
            key={id}
            group={group}
            initialId={id}
          />

          <RelatedProducts
            group={group}
            groups={groups}
          />
        </>
      )}
    </main>
  );
}

function ProductDetail({
  group,
  initialId
}: {
  group: CatalogGroup;
  initialId: string;
}) {

  const { cart, add, change, ready } = useCart();

  const [chosen, setChosen] = useState(initialId);
  const [quantity, setQuantity] = useState(1);
  const [chosenPhoto, setChosenPhoto] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const zoomRef = useRef<HTMLDialogElement>(null);

  const selected =
    group.variants.find(v => v.id === chosen) ||
    group.variants.find(v => v.stock > 0) ||
    group.variants[0];

  const price = publicPrice(selected.price);
  const discounted = transferPrice(price);

  const inCart =
    cart.find(line => line.id === selected.id)?.quantity || 0;

  const remaining = Math.max(
    0,
    selected.stock - inCart
  );

  const amount = Math.min(quantity, remaining);

  const photos = catalogPhotos(group, selected);
  const cover = catalogImage(group, selected);
  const image = chosenPhoto && photos.includes(chosenPhoto) ? chosenPhoto : cover;

  function choose(id: string) {
    setChosen(id);
    setChosenPhoto(null);
    setQuantity(1);
    setMessage("");
  }

  function addToCart() {
    if (!ready || amount < 1) return;

    add({
      id: selected.id,
      name: selected.name,
      description: selected.description,
      imageUrl: cover,
      price: selected.price,
      stock: selected.stock
    });

    if (amount > 1) {
      change(selected.id, amount - 1);
    }

    setMessage(
      amount === 1
        ? "Producto agregado al carrito"
        : amount + " unidades agregadas al carrito"
    );

    setQuantity(1);
  }

  return (
    <>

      <div className="mt-6 grid items-start gap-5 md:grid-cols-2 md:gap-8">

        {/* FOTOGRAFIA */}

        <div className="min-w-0">

          <div className="overflow-hidden rounded-3xl bg-white shadow-soft">

            {image ? (
              <button
                type="button"
                onClick={() => zoomRef.current?.showModal()}
                className="relative block aspect-square w-full cursor-zoom-in"
                aria-label="Ampliar fotografía"
              >
                <img
                  src={image}
                  alt={selected.name}
                  className="h-full w-full object-contain p-5"
                />

                <span className="absolute bottom-4 right-4 rounded-full bg-white p-3 shadow">
                  <ZoomIn size={22}/>
                </span>
              </button>
            ) : (
              <div className="grid aspect-square place-items-center bg-[#eee8d7]">
                <div className="text-center text-[#77772f]">
                  <PackageOpen
                    size={75}
                    strokeWidth={1.2}
                    className="mx-auto"
                  />
                  <p className="mt-3 text-sm">
                    Fotografía pendiente
                  </p>
                </div>
              </div>
            )}

          </div>

          {/* GALERÍA DE LA VARIANTE SELECCIONADA */}

          {photos.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-2" aria-label="Galería de fotografías">
              {photos.map((photo, index) => (
                <button
                  key={photo}
                  type="button"
                  onClick={() => setChosenPhoto(photo)}
                  aria-label={"Ver fotografía " + (index + 1)}
                  aria-pressed={image === photo}
                  className={
                    "shrink-0 rounded-xl border-2 bg-white p-2 " +
                    (image === photo ? "border-[#77772f]" : "border-transparent")
                  }
                >
                  <img
                    src={photo}
                    alt={selected.name + " · fotografía " + (index + 1)}
                    className="size-16 object-contain sm:size-20"
                  />
                </button>
              ))}
            </div>
          )}

        </div>

        {/* INFORMACION DEL PRODUCTO */}

        <section className="min-w-0 rounded-3xl bg-white p-5 shadow-soft sm:p-8">

          <div className="flex flex-wrap items-center gap-2 text-xs">

            {group.brand && (
              <span className="font-black uppercase tracking-wider text-[#77772f]">
                {group.brand}
              </span>
            )}

            <span className="rounded-full bg-[#f3efe3] px-3 py-1">
              {group.category}
            </span>

          </div>

          <h1 className="display mt-4 break-words text-3xl font-bold sm:text-5xl">
            {group.name}
          </h1>

          {selected.sku && (
            <p className="mt-2 text-xs text-black/50">
              Código: {selected.sku}
            </p>
          )}

          {/* PRECIOS */}

          <div className="mt-6">

            <strong className="block text-4xl font-black text-[#303216]">
              {formatPrice(price)}
            </strong>

            <div className="mt-3 rounded-2xl bg-[#f3f4e5] p-4">

              <span className="block text-sm font-bold text-[#77772f]">
                10% de descuento con transferencia
              </span>

              <strong className="mt-1 block text-2xl text-[#52551e]">
                {formatPrice(discounted)}
              </strong>

            </div>

          </div>

          {/* VARIANTES */}

          {(selected.size || selected.color || group.variants.length > 1) && (
            <div className="mt-6">

              <h2 className="text-sm font-black">
                Talle / color
              </h2>

              <div className="mt-3 flex flex-wrap gap-2">

                {group.variants.map(v => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => choose(v.id)}
                    aria-pressed={selected.id === v.id}
                    className={
                      "rounded-xl border px-4 py-3 text-sm font-bold transition " +
                      (selected.id === v.id
                        ? "border-[#77772f] bg-[#77772f] text-white"
                        : "border-black/15 bg-white hover:border-[#77772f]") +
                      (v.stock <= 0 ? " opacity-50" : "")
                    }
                  >
                    {variantLabel(v)}
                    {v.stock <= 0 && " · Agotado"}
                  </button>
                ))}

              </div>

            </div>
          )}

          {/* STOCK */}

          <p className={
            "mt-5 text-sm font-bold " +
            (selected.stock > 0
              ? "text-green-800"
              : "text-red-700")
          }>
            {selected.stock > 0
              ? selected.stock + " unidades en stock"
              : "Producto agotado"}
          </p>

          {/* CANTIDAD */}

          <div className="mt-6">

            <span className="block text-sm font-bold">
              Cantidad
            </span>

            <div className="mt-2 inline-flex items-center overflow-hidden rounded-xl border border-black/15">

              <button
                type="button"
                aria-label="Reducir cantidad"
                disabled={amount <= 1}
                onClick={() => setQuantity(Math.max(1, amount - 1))}
                className="grid size-12 place-items-center disabled:opacity-30"
              >
                <Minus size={18}/>
              </button>

              <span className="min-w-12 text-center font-black">
                {amount}
              </span>

              <button
                type="button"
                aria-label="Aumentar cantidad"
                disabled={amount >= remaining}
                onClick={() => setQuantity(Math.min(remaining, amount + 1))}
                className="grid size-12 place-items-center disabled:opacity-30"
              >
                <Plus size={18}/>
              </button>

            </div>

            {inCart > 0 && (
              <p className="mt-2 text-xs text-black/55">
                Ya tenés {inCart} en tu carrito.
              </p>
            )}

          </div>

          {/* COMPRA */}

          <button
            type="button"
            disabled={!ready || remaining <= 0}
            onClick={addToCart}
            className="button mt-6 w-full bg-[#77772f] py-4 text-white disabled:opacity-40"
          >
            <ShoppingBag size={21}/>

            {!ready ? "Cargando…" :
              selected.stock <= 0 ? "Sin stock" :
              remaining <= 0 ? "Stock máximo en carrito" :
              "Agregar al carrito"}
          </button>

          {message && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-800"
            >
              <CheckCircle2
                size={19}
                className="shrink-0"
              />
              {message}
            </div>
          )}

          <Link
            href="/carrito"
            className="mt-3 block text-center text-sm font-bold text-[#77772f]"
          >
            Ver mi carrito
          </Link>

        </section>

      </div>

      {/* DESCRIPCION Y CARACTERISTICAS */}

      <section className="mt-8 rounded-3xl bg-white p-6 sm:p-8">

        <h2 className="display text-3xl font-bold">
          Información del producto
        </h2>

        {selected.description && (
          <p className="mt-4 whitespace-pre-line leading-relaxed text-black/70">
            {selected.description}
          </p>
        )}

        <dl className="mt-5 grid gap-3 sm:grid-cols-2">

          {[
            ["Marca", group.brand],
            ["Categoría", group.category],
            ["Talle", selected.size],
            ["Color / diseño", selected.color],
            ["Código", selected.sku]
          ].filter(([, value]) => value).map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl bg-[#f7f5ee] p-4"
            >
              <dt className="text-xs text-black/50">
                {label}
              </dt>
              <dd className="mt-1 font-bold">
                {value}
              </dd>
            </div>
          ))}

        </dl>

      </section>

      {/* VISOR DE FOTOGRAFIA */}

      <dialog
        ref={zoomRef}
        onClick={event => {
          if (event.target === event.currentTarget) {
            zoomRef.current?.close();
          }
        }}
        className="fixed inset-0 m-auto w-[92vw] max-w-4xl rounded-2xl bg-white p-4 backdrop:bg-black/70"
      >
        <div className="relative">

          <button
            type="button"
            aria-label="Cerrar fotografía"
            onClick={() => zoomRef.current?.close()}
            className="absolute right-1 top-1 rounded-full bg-white p-3 shadow"
          >
            <X size={23}/>
          </button>

          {image && (
            <img
              src={image}
              alt={selected.name}
              className="mx-auto max-h-[78dvh] w-full object-contain"
            />
          )}

        </div>
      </dialog>

    </>
  );
}

function RelatedProducts({
  group,
  groups
}: {
  group: CatalogGroup;
  groups: CatalogGroup[];
}) {

  const related = groups.filter(g =>
    g.id !== group.id &&
    g.category === group.category &&
    g.variants.some(v => v.stock > 0)
  ).slice(0, 4);

  if (!related.length) return null;

  return (
    <section className="mt-12">

      <h2 className="display text-3xl font-bold sm:text-4xl">
        También te puede gustar
      </h2>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">

        {related.map(g => (
          <CatalogCard key={g.id} group={g}/>
        ))}

      </div>

    </section>
  );
}
