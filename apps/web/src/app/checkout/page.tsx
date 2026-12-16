"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  User,
  Truck,
  Store,
  ShoppingBag,
  MapPin,
  ShieldCheck
} from "lucide-react";

import { useCart, money } from "../../components/cart-context";
import {
  transferDiscount,
  transferPrice
} from "../../components/pricing";
import { Landmark, CreditCard } from "lucide-react";

export default function CheckoutPage() {
  const { cart, count, total, ready } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryMethod, setDeliveryMethod] =
    useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<"TRANSFER" | "MERCADOPAGO">("MERCADOPAGO");

  const discount = paymentMethod==="TRANSFER"
    ? transferDiscount(total)
    : 0;

  const finalTotal = paymentMethod==="TRANSFER"
    ? transferPrice(total)
    : total;

  const inputClass =
    "mt-2 w-full rounded-xl border border-black/15 bg-[#fffbed] px-4 py-3 outline-none focus:border-[#77772f]";

  if (!ready) {
    return (
      <main className="public-checkout container py-20">
        Cargando compra...
      </main>
    );
  }

  if (!cart.length) {
    return (
      <main className="public-checkout container min-h-[65vh] py-20 text-center">
        <ShoppingBag
          size={55}
          className="mx-auto text-[#77772f]"
        />
        <h1 className="display mt-6 text-4xl font-bold">
          Tu carrito está vacío
        </h1>
        <Link
          href="/tienda"
          className="button mt-6 bg-[#77772f] text-white"
        >
          Ir a la tienda
        </Link>
      </main>
    );
  }

  return (
    <main className="public-checkout container py-12 md:py-16">

      <Link
        href="/carrito"
        className="inline-flex items-center gap-2 font-bold text-[#77772f]"
      >
        <ArrowLeft size={18}/> Volver al carrito
      </Link>

      <h1 className="display mt-5 text-4xl font-bold md:text-6xl">
        Finalizar compra
      </h1>

      <p className="mt-3 text-black/55">
        Estás a un paso de consentir a tu perro.
      </p>

      <form
        onSubmit={e=>e.preventDefault()}
        className="checkout-layout mt-10 grid items-start gap-8 lg:grid-cols-[1fr_380px]"
      >

        <div className="checkout-fields space-y-6">

          <section className="checkout-section rounded-[2rem] bg-white p-6 shadow-soft md:p-8">

            <h2 className="flex items-center gap-3 text-2xl font-black">
              <User className="text-[#77772f]"/>
              Datos personales
            </h2>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">

              <label className="font-bold sm:col-span-2">
                Nombre y apellido *
                <input
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={e=>setCustomerName(e.target.value)}
                  placeholder="Nombre completo"
                  className={inputClass}
                />
              </label>

              <label className="font-bold">
                Teléfono *
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={e=>setCustomerPhone(e.target.value)}
                  placeholder="099 123 456"
                  className={inputClass}
                />
              </label>

              <label className="font-bold">
                Correo electrónico
                <input
                  type="email"
                  autoComplete="email"
                  value={customerEmail}
                  onChange={e=>setCustomerEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className={inputClass}
                />
              </label>

            </div>
          </section>

          <section className="checkout-section rounded-[2rem] bg-white p-6 shadow-soft md:p-8">

            <h2 className="flex items-center gap-3 text-2xl font-black">
              <Truck className="text-[#77772f]"/>
              Método de entrega
            </h2>

            <div className="checkout-delivery mt-6 grid gap-4 sm:grid-cols-2">

              <button
                type="button"
                aria-pressed={deliveryMethod==="PICKUP"}
                onClick={()=>setDeliveryMethod("PICKUP")}
                className={`rounded-2xl border-2 p-5 text-left ${
                  deliveryMethod==="PICKUP"
                    ? "border-[#77772f] bg-[#f7f1df]"
                    : "border-black/10"
                }`}
              >
                <Store className="text-[#77772f]"/>
                <strong className="mt-3 block">
                  Retiro en el local
                </strong>
                <span className="mt-2 block text-sm text-black/55">
                  Sin costo de envío
                </span>
              </button>

              <button
                type="button"
                aria-pressed={deliveryMethod==="DELIVERY"}
                onClick={()=>setDeliveryMethod("DELIVERY")}
                className={`rounded-2xl border-2 p-5 text-left ${
                  deliveryMethod==="DELIVERY"
                    ? "border-[#77772f] bg-[#f7f1df]"
                    : "border-black/10"
                }`}
              >
                <Truck className="text-[#77772f]"/>
                <strong className="mt-3 block">
                  Envío a domicilio
                </strong>
                <span className="mt-2 block text-sm text-black/55">
                  Costo a determinar
                </span>
              </button>

            </div>

            {deliveryMethod==="DELIVERY" ? (
              <div className="mt-6">
                <label className="font-bold">
                  Dirección de entrega *
                  <input
                    required
                    autoComplete="street-address"
                    value={address}
                    onChange={e=>setAddress(e.target.value)}
                    placeholder="Calle, número, barrio y localidad"
                    className={inputClass}
                  />
                </label>
              </div>
            ) : (
              <div className="mt-6 flex items-start gap-3 rounded-xl bg-[#f7f1df] p-4">
                <MapPin
                  size={22}
                  className="shrink-0 text-[#77772f]"
                />
                <div>
                  <strong>La Casa de los Primos</strong>
                  <p className="mt-1 text-sm text-black/60">
                    Zona Ruta Perimetral 102 y Belloni,
                    Montevideo.
                  </p>
                </div>
              </div>
            )}

            <label className="mt-6 block font-bold">
              Observaciones
              <textarea
                rows={3}
                value={notes}
                onChange={e=>setNotes(e.target.value)}
                placeholder="Indicaciones adicionales para tu pedido..."
                className={inputClass}
              />
            </label>

          </section>

          <section className="checkout-section rounded-[2rem] bg-white p-6 shadow-soft md:p-8">

            <h2 className="flex items-center gap-3 text-2xl font-black">
              <CreditCard className="text-[#77772f]"/>
              Método de pago
            </h2>

            <div className="mt-6 space-y-4">

              <button
                type="button"
                aria-pressed={paymentMethod==="MERCADOPAGO"}
                onClick={()=>setPaymentMethod("MERCADOPAGO")}
                className={`checkout-payment flex w-full items-center gap-4 rounded-2xl border-2 p-5 text-left ${
                  paymentMethod==="MERCADOPAGO"
                    ? "border-[#77772f] bg-[#f7f1df]"
                    : "border-black/10"
                }`}
              >
                <CreditCard
                  size={30}
                  className="shrink-0 text-[#77772f]"
                />
                <div className="flex-1">
                  <strong className="block">
                    Mercado Pago
                  </strong>
                  <span className="mt-1 block text-sm text-black/55">
                    Tarjetas de crédito y débito
                  </span>
                </div>
                <span className="text-lg font-black">
                  {money(total)}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={paymentMethod==="TRANSFER"}
                onClick={()=>setPaymentMethod("TRANSFER")}
                className={`checkout-payment flex w-full items-center gap-4 rounded-2xl border-2 p-5 text-left ${
                  paymentMethod==="TRANSFER"
                    ? "border-[#77772f] bg-[#f7f1df]"
                    : "border-black/10"
                }`}
              >
                <Landmark
                  size={30}
                  className="shrink-0 text-[#77772f]"
                />
                <div className="flex-1">
                  <strong className="block">
                    Transferencia bancaria
                  </strong>
                  <span className="mt-1 block text-sm font-bold text-[#77772f]">
                    10% de descuento
                  </span>
                </div>
                <span className="text-lg font-black text-[#77772f]">
                  {money(transferPrice(total))}
                </span>
              </button>

            </div>

            {paymentMethod==="TRANSFER" && (
              <div className="mt-5 rounded-xl bg-[#f7f1df] p-4 text-sm text-[#303216]">
                Ahorrás <strong>{money(discount)}</strong> pagando
                mediante transferencia bancaria.
              </div>
            )}

          </section>

        </div>

        <aside className="checkout-summary rounded-[2rem] bg-white p-7 shadow-soft lg:sticky lg:top-28">

          <h2 className="text-2xl font-black">
            Resumen del pedido
          </h2>

          <p className="mt-2 text-sm text-black/55">
            {count} unidades en tu carrito
          </p>

          <div className="mt-6 space-y-4">

            {cart.map(product=>(
              <div
                key={product.id}
                className="checkout-product flex items-center gap-3 border-b border-black/10 pb-4"
              >

                <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#ded1ae]">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ShoppingBag
                      size={20}
                      className="text-[#77772f]"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <strong className="block text-sm">
                    {product.name}
                  </strong>
                  <span className="text-xs text-black/55">
                    Cantidad: {product.quantity}
                  </span>
                </div>

                <strong className="text-sm">
                  {money(product.price*product.quantity)}
                </strong>

              </div>
            ))}

          </div>

          <div className="mt-6 space-y-4">

            <div className="flex justify-between">
              <span>Subtotal</span>
              <strong>{money(total)}</strong>
            </div>

            <div className="flex justify-between">
              <span>Envío</span>
              <strong>
                {deliveryMethod==="PICKUP"
                  ? "Gratis"
                  : "A determinar"}
              </strong>
            </div>

            {paymentMethod==="TRANSFER" && (
              <div className="flex justify-between font-bold text-[#77772f]">
                <span>Descuento (10%)</span>
                <span>- {money(discount)}</span>
              </div>
            )}

            <div className="flex justify-between border-t pt-5 text-xl font-black">
              <span>{deliveryMethod==="PICKUP" ? "Total" : "Total sin envío"}</span>
              <span>{money(finalTotal)}</span>
            </div>

          </div>

          <button
            type="submit"
            disabled
            className="button mt-6 w-full bg-[#77772f] text-white disabled:opacity-50"
          >
            {paymentMethod==="TRANSFER"
              ? "Confirmar pedido"
              : "Pagar con Mercado Pago"}
          </button>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-black/50">
            <ShieldCheck size={16}/>
            Pago todavía no habilitado
          </div>

        </aside>

      </form>

    </main>
  );
}
