"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  Minus,
  Plus,
  Trash2
} from "lucide-react";
import { useCart, money } from "../../components/cart-context";

export default function CartPage() {
  const {
    cart, count, total, ready, change, remove, clear
  } = useCart();

  return (
    <main className="public-cart container min-h-[65vh] py-12 md:py-16">

      <Link
        href="/tienda"
        className="inline-flex items-center gap-2 font-bold text-[#77772f]"
      >
        <ArrowLeft size={18}/> Seguir comprando
      </Link>

      <h1 className="display mt-5 text-4xl font-bold md:text-6xl">
        Tu carrito
      </h1>

      {!ready ? (
        <p className="mt-8">Cargando carrito...</p>
      ) : cart.length === 0 ? (
        <div className="cart-empty mt-10 rounded-[2rem] bg-white p-12 text-center shadow-soft">
          <ShoppingBag size={54} className="mx-auto text-[#77772f]"/>
          <h2 className="mt-5 text-2xl font-black">
            Tu carrito esta vacio
          </h2>
          <p className="mt-3 text-black/55">
            Encontra todo lo que necesita tu perro en nuestra tienda.
          </p>
          <Link
            href="/tienda"
            className="button mt-6 bg-[#77772f] text-white"
          >
            Ver productos
          </Link>
        </div>
      ) : (
        <div className="cart-layout mt-10 grid items-start gap-8 lg:grid-cols-[1fr_360px]">

          <section className="space-y-4">

            {cart.map(product => (
              <article
                key={product.id}
                className="cart-item flex flex-wrap items-center gap-5 rounded-[2rem] bg-white p-5 shadow-soft"
              >
                <div className="cart-image grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#ded1ae]">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ShoppingBag className="text-[#77772f]"/>
                  )}
                </div>

                <div className="cart-info min-w-0 flex-1">
                  <h2 className="text-lg font-black">
                    {product.name}
                  </h2>
                  <p className="mt-1 text-sm text-black/55">
                    {money(product.price)} por unidad
                  </p>

                  <div className="cart-quantity mt-4 flex items-center gap-3">
                    <button
                      aria-label="Reducir cantidad"
                      onClick={()=>change(product.id,-1)}
                      className="rounded-full border p-2"
                    >
                      <Minus size={16}/>
                    </button>

                    <strong>{product.quantity}</strong>

                    <button
                      aria-label="Aumentar cantidad"
                      disabled={product.quantity>=product.stock}
                      onClick={()=>change(product.id,1)}
                      className="rounded-full border p-2 disabled:opacity-30"
                    >
                      <Plus size={16}/>
                    </button>

                    {product.quantity>=product.stock && (
                      <span className="text-xs text-black/50">
                        Stock maximo
                      </span>
                    )}
                  </div>
                </div>

                <div className="cart-item-total ml-auto text-right">
                  <strong className="block text-xl text-[#77772f]">
                    {money(product.price*product.quantity)}
                  </strong>

                  <button
                    aria-label={`Eliminar ${product.name}`}
                    onClick={()=>remove(product.id)}
                    className="mt-3 text-red-600"
                  >
                    <Trash2 size={18}/>
                  </button>
                </div>
              </article>
            ))}

            <button
              onClick={()=>{
                if(window.confirm("¿Vaciar el carrito?")) clear();
              }}
              className="mt-3 text-sm font-bold text-red-600"
            >
              Vaciar carrito
            </button>

          </section>

          <aside className="cart-summary rounded-[2rem] bg-white p-7 shadow-soft">
            <h2 className="text-2xl font-black">
              Resumen de compra
            </h2>

            <div className="mt-6 flex justify-between">
              <span>Productos</span>
              <strong>{count}</strong>
            </div>

            <div className="mt-4 flex justify-between">
              <span>Subtotal</span>
              <strong>{money(total)}</strong>
            </div>

            <div className="mt-4 flex justify-between text-sm text-black/55">
              <span>Envio</span>
              <span>A calcular</span>
            </div>

            <div className="mt-6 flex justify-between border-t pt-6 text-xl font-black">
              <span>Subtotal actual</span>
              <span>{money(total)}</span>
            </div>

            <Link
              href="/checkout"
              className="button mt-6 w-full bg-[#77772f] text-white"
            >
              Continuar compra
            </Link>

            <p className="mt-3 text-center text-xs text-black/50">
              Completa tus datos y elegi como recibir tu pedido.
            </p>
          </aside>

        </div>
      )}
    </main>
  );
}
