"use client";

import Link from "next/link";
import {
  useState,
  useRef,
  useEffect,
  type FormEvent
} from "react";
import {
  ArrowLeft,
  User,
  Truck,
  Store,
  ShoppingBag,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  AlertCircle
} from "lucide-react";

import { useCart, money } from "../../components/cart-context";
import {
  transferDiscount,
  transferPrice
} from "../../components/pricing";
import { Landmark, CreditCard } from "lucide-react";
import { useStoreSettings, whatsappLink } from "../../components/store-settings";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/$/, "");

const CHECKOUT_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_TRANSFER_CHECKOUT === "true";

const MP_ENABLED = process.env.NEXT_PUBLIC_ENABLE_MERCADOPAGO_CHECKOUT === "true";

const ATTEMPT_KEY = "primos_checkout_attempt_v1";

type TransferInstructions = {
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  accountType: string;
  currency: string;
  whatsappNumber?: string;
  notes: string;
};

type Receipt = {
  orderId: string;
  orderNumber: number;
  status: string;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  total: number;
  transferInstructions?: TransferInstructions | null;
  paymentUrl?: string | null;
};

type CheckoutPayload = {
  checkoutKey: string;
  expectedTotal: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  deliveryMethod: "PICKUP";
  paymentMethod: "TRANSFER" | "MERCADOPAGO";
  items: {
    productId: string;
    quantity: number;
  }[];
};

export default function CheckoutPage() {
  const { cart, count, total, ready, clear } = useCart();
  const { settings, status: settingsStatus } = useStoreSettings();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryMethod, setDeliveryMethod] =
    useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [notes, setNotes] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<"TRANSFER" | "MERCADOPAGO">(MP_ENABLED ? "MERCADOPAGO" : "TRANSFER");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const [pending, setPending] =
    useState<CheckoutPayload | null>(null);

  const [attemptReady, setAttemptReady] = useState(false);
  const requestLock = useRef(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(ATTEMPT_KEY);

      if (saved) {
        const attempt = JSON.parse(saved);

        if (
          attempt &&
          typeof attempt.checkoutKey === "string" &&
          Array.isArray(attempt.items) &&
          ["TRANSFER", "MERCADOPAGO"].includes(attempt.paymentMethod)
        ) {
          setPending(attempt);
          setCustomerName(attempt.customerName);
          setCustomerPhone(attempt.customerPhone);
          setCustomerEmail(attempt.customerEmail);
          setNotes(attempt.notes);
          setDeliveryMethod("PICKUP");
          setPaymentMethod(attempt.paymentMethod);

          setError(
            "Hay un intento de compra pendiente. " +
            "Reintentá para comprobar su resultado."
          );
        }
      }
    } catch {
      setError(
        "No se pudo recuperar el intento anterior."
      );
    } finally {
      setAttemptReady(true);
    }
  }, []);

  useEffect(() => {
    if (pending || settingsStatus !== "ready") return;
    if (deliveryMethod === "PICKUP" && !settings.pickupEnabled && settings.deliveryConsultationEnabled) {
      setDeliveryMethod("DELIVERY");
    } else if (deliveryMethod === "DELIVERY" && !settings.deliveryConsultationEnabled && settings.pickupEnabled) {
      setDeliveryMethod("PICKUP");
    }
  }, [pending, settingsStatus, settings.pickupEnabled, settings.deliveryConsultationEnabled, deliveryMethod]);

  const discount = paymentMethod==="TRANSFER"
    ? transferDiscount(total)
    : 0;

  const finalTotal = paymentMethod==="TRANSFER"
    ? transferPrice(total)
    : total;

  const inputClass =
    "mt-2 w-full rounded-xl border border-black/15 bg-[#f6f1e5] px-4 py-3 outline-none focus:border-[#606b35]";

  const exceedsOrderLimits = count > 10 || cart.some(product => product.quantity > 5);

  const canSubmit =
    ((pending?.paymentMethod || paymentMethod) === "TRANSFER" ? CHECKOUT_ENABLED : MP_ENABLED) &&
    attemptReady &&
    !submitting &&
    (
      pending !== null ||
      (
        settingsStatus === "ready" &&
        settings.pickupEnabled &&
        Boolean(settings.contactEmail.trim()) &&
        deliveryMethod === "PICKUP" &&
        cart.length > 0 &&
        !exceedsOrderLimits
      )
    );

  async function submitOrder(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (requestLock.current || !canSubmit) return;

    if (
      !pending &&
      (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim())
    ) {
      setError("Completá tu nombre, teléfono y correo electrónico.");
      return;
    }

    requestLock.current = true;
    setSubmitting(true);
    setError("");

    try {
      let payload = pending;

      if (!payload) {
        payload = {
          checkoutKey: crypto.randomUUID(),
          expectedTotal: finalTotal,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          notes: notes.trim(),
          deliveryMethod: "PICKUP",
          paymentMethod,
          items: cart.map(product => ({
            productId: product.id,
            quantity: product.quantity
          })).sort((a, b) =>
            a.productId.localeCompare(b.productId)
          )
        };

        // Guardar antes de enviar para recuperar
        // el mismo intento si se recarga la pagina.
        sessionStorage.setItem(
          ATTEMPT_KEY,
          JSON.stringify(payload)
        );

        setPending(payload);
      }

      const response = await fetch(
        `${API_URL}/checkout`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20000)
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const message = Array.isArray(result.message)
          ? result.message.join(". ")
          : result.message ||
            "No se pudo confirmar el pedido.";

        // Errores definitivos de validacion:
        // permiten corregir los datos y volver a intentar.
        const definitive =
          response.status === 400 ||
          (
            response.status === 409 &&
            typeof message === "string" &&
            (
              message.startsWith("Los precios cambiaron") ||
              message.startsWith("Stock insuficiente") ||
              message.startsWith("No podemos aceptar otro pedido con estos datos")
            )
          );

        if (definitive) {
          sessionStorage.removeItem(ATTEMPT_KEY);
          setPending(null);
        }

        throw new Error(message);
      }

      if (
        typeof result.orderId !== "string" ||
        !Number.isInteger(result.orderNumber) ||
        !Number.isFinite(result.total) ||
        result.paymentMethod !== payload.paymentMethod ||
        Math.round(result.total * 100) !==
          Math.round(payload.expectedTotal * 100)
      ) {
        throw new Error(
          "No se pudo verificar la confirmación. Reintentá."
        );
      }

      if (payload.paymentMethod === "MERCADOPAGO" && result.paymentReview) {
        throw new Error("Este pago requiere revisión. Consultá por WhatsApp y no realices otro pago.");
      }
      if (payload.paymentMethod === "MERCADOPAGO" && result.paymentUrl) {
        const url = new URL(result.paymentUrl);
        if (url.protocol !== "https:" || url.hostname !== "www.mercadopago.com.uy" || url.port || url.username || url.password || !url.pathname.startsWith("/checkout/")) {
          throw new Error("No pudimos verificar el enlace de pago.");
        }
        // Preserve the original attempt until the payment reaches a known state.
        window.location.assign(url.href);
        return;
      }
      if (payload.paymentMethod === "MERCADOPAGO" && result.status === "PENDING_PAYMENT") {
        throw new Error("El pago está pendiente de verificación. Reintentá para consultar el estado; no realices otro pago.");
      }
      setReceipt(result);
      setPending(null);
      sessionStorage.removeItem(ATTEMPT_KEY);
      if (result.status !== "CANCELLED") clear();

    } catch (err) {
      if (
        err instanceof Error &&
        (
          err.name === "TimeoutError" ||
          err.name === "AbortError" ||
          err instanceof TypeError
        )
      ) {
        setError(
          "No pudimos comprobar el resultado del pedido. " +
          "Reintentá sin modificar la compra."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Ocurrió un error inesperado."
        );
      }
    } finally {
      requestLock.current = false;
      setSubmitting(false);
    }
  }

  // Mostrar confirmacion antes de comprobar
  // si el carrito esta vacio.
  if (receipt) {
    return (
      <main className="public-checkout container min-h-[65vh] py-12">
        <div className="mx-auto max-w-xl rounded-[2rem] bg-white p-6 text-center shadow-soft md:p-10">

          <CheckCircle2
            size={64}
            className="mx-auto text-[#606b35]"
          />

          <h1 className="display mt-5 text-4xl font-bold">
            {receipt.status === "CANCELLED" ? "Pedido cancelado" : receipt.paymentMethod === "MERCADOPAGO" ? "Pago confirmado" : "¡Pedido recibido!"}
          </h1>

          <p className="mt-3 text-black/60">
            Gracias por comprar en La Casa de los Primos.
          </p>

          <div className="mt-6 rounded-2xl bg-[#f6f1e5] p-5">
            <p className="text-sm text-black/60">
              Número de pedido
            </p>
            <strong className="mt-2 block text-3xl text-[#606b35]">
              #{receipt.orderNumber}
            </strong>
          </div>

          <div className="mt-6 space-y-3 text-left">
            <div className="flex justify-between gap-3">
              <span>Subtotal</span>
              <strong>{money(receipt.subtotal)}</strong>
            </div>

            {receipt.paymentMethod === "TRANSFER" && <div className="flex justify-between gap-3 text-[#606b35]">
              <span>Descuento (10%)</span>
              <strong>- {money(receipt.discountAmount)}</strong>
            </div>}

            <div className="flex justify-between gap-3 border-t pt-4 text-xl font-black">
              <span>Total</span>
              <span>{money(receipt.total)}</span>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            <strong>
              {receipt.status === "PENDING_PAYMENT"
                ? "Pendiente de pago"
                : "Estado: " + receipt.status}
            </strong>
            {receipt.status === "PENDING_PAYMENT" && receipt.transferInstructions ? (
              <div className="mt-4 space-y-3 text-left">
                <p>Transferí únicamente el total indicado de este pedido.</p>
                <dl className="space-y-2 rounded-xl bg-white p-4">
                  <div><dt className="text-xs text-black/55">Banco</dt><dd className="font-bold break-words">{receipt.transferInstructions.bankName}</dd></div>
                  <div><dt className="text-xs text-black/55">Titular</dt><dd className="font-bold break-words">{receipt.transferInstructions.accountHolder}</dd></div>
                  <div><dt className="text-xs text-black/55">Cuenta</dt><dd className="font-mono font-bold break-all">{receipt.transferInstructions.accountNumber}</dd></div>
                  {receipt.transferInstructions.accountType && <div><dt className="text-xs text-black/55">Tipo</dt><dd>{receipt.transferInstructions.accountType}</dd></div>}
                  <div><dt className="text-xs text-black/55">Moneda</dt><dd>{receipt.transferInstructions.currency}</dd></div>
                </dl>
                {receipt.transferInstructions.notes && <p className="whitespace-pre-line break-words">{receipt.transferInstructions.notes}</p>}
                <p>Indicá el pedido #{receipt.orderNumber} al comunicar tu pago.</p>
                <a className="button w-full bg-[#606b35] text-white"
                  href={whatsappLink(receipt.transferInstructions.whatsappNumber || settings.whatsappNumber, "Hola, quiero informar el pago del pedido #" + receipt.orderNumber + ".")}>
                  Enviar comprobante por WhatsApp
                </a>
              </div>
            ) : receipt.status === "PENDING_PAYMENT" ? (
              <p className="mt-2">Pedido de prueba por transferencia bancaria. No realices ningún pago todavía.</p>
            ) : (
              <p className="mt-2">{receipt.status === "CANCELLED" ? "No realices ningún pago para este pedido. Si ya pagaste, consultá a la tienda." : "No es necesario realizar un nuevo pago."}</p>
            )}
          </div>

          <Link
            href="/tienda"
            className="button mt-6 w-full bg-[#606b35] text-white"
          >
            Volver a la tienda
          </Link>

        </div>
      </main>
    );
  }

  if (!ready || !attemptReady) {
    return (
      <main className="public-checkout container py-20">
        Cargando compra...
      </main>
    );
  }

  if (!cart.length && !pending) {
    return (
      <main className="public-checkout container min-h-[65vh] py-20 text-center">
        <ShoppingBag
          size={55}
          className="mx-auto text-[#606b35]"
        />
        <h1 className="display mt-6 text-4xl font-bold">
          Tu carrito está vacío
        </h1>
        <Link
          href="/tienda"
          className="button mt-6 bg-[#606b35] text-white"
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
        className="inline-flex items-center gap-2 font-bold text-[#606b35]"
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
        onSubmit={submitOrder}
        className="checkout-layout mt-10 grid items-start gap-8 lg:grid-cols-[1fr_380px]"
      >

        <fieldset
          disabled={submitting || pending !== null}
          className="checkout-fields min-w-0 space-y-6"
        >

          <section className="checkout-section rounded-[2rem] bg-white p-6 shadow-soft md:p-8">

            <h2 className="flex items-center gap-3 text-2xl font-black">
              <User className="text-[#606b35]"/>
              Datos personales
            </h2>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">

              <label className="font-bold sm:col-span-2">
                Nombre y apellido *
                <input
                  required
                  autoComplete="name"
                  maxLength={150}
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
                  maxLength={40}
                  value={customerPhone}
                  onChange={e=>setCustomerPhone(e.target.value)}
                  placeholder="099 123 456"
                  className={inputClass}
                />
              </label>

              <label className="font-bold">
                Correo electrónico
                <input
                  required={!pending}
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  value={customerEmail}
                  onChange={e=>setCustomerEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className={inputClass}
                />
                <span className="mt-2 block text-xs font-normal text-black/60">Usaremos este correo para enviarte la confirmación de tu pedido.</span>
              </label>

            </div>
          </section>

          <section className="checkout-section rounded-[2rem] bg-white p-6 shadow-soft md:p-8">

            <h2 className="flex items-center gap-3 text-2xl font-black">
              <Truck className="text-[#606b35]"/>
              Método de entrega
            </h2>

            {settingsStatus !== "ready" && !pending && (
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                {settingsStatus === "loading" ? "Consultando disponibilidad..." : "No se pudo comprobar la configuración de entrega. Recargá la página."}
              </p>
            )}

            <div className="checkout-delivery mt-6 grid gap-4 sm:grid-cols-2">
              {(settings.pickupEnabled || pending) && (
                <button type="button" aria-pressed={deliveryMethod==="PICKUP"}
                  onClick={()=>setDeliveryMethod("PICKUP")}
                  className={`rounded-2xl border-2 p-5 text-left ${deliveryMethod==="PICKUP" ? "border-[#606b35] bg-[#f6f1e5]" : "border-black/10"}`}>
                  <Store className="text-[#606b35]"/>
                  <strong className="mt-3 block">Retiro en el local</strong>
                  <span className="mt-2 block text-sm text-black/55">Sin costo de envío</span>
                </button>
              )}
              {settings.deliveryConsultationEnabled && (
                <button type="button" aria-pressed={deliveryMethod==="DELIVERY"}
                  onClick={()=>setDeliveryMethod("DELIVERY")}
                  className={`rounded-2xl border-2 p-5 text-left ${deliveryMethod==="DELIVERY" ? "border-[#606b35] bg-[#f6f1e5]" : "border-black/10"}`}>
                  <Truck className="text-[#606b35]"/>
                  <strong className="mt-3 block">Consultar envío</strong>
                  <span className="mt-2 block text-sm text-black/55">Costo y disponibilidad a consultar</span>
                </button>
              )}
            </div>

            {!settings.pickupEnabled && !settings.deliveryConsultationEnabled && !pending ? (
              <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Por el momento no hay métodos de entrega habilitados.</p>
            ) : deliveryMethod==="DELIVERY" ? (
              <div className="mt-6 rounded-xl bg-[#f6f1e5] p-4">
                <strong>Coordiná tu envío</strong>
                <p className="mt-2 whitespace-pre-line break-words text-sm text-black/65">
                  {settings.deliveryNotes || "Consultá disponibilidad y costo de envío."}
                </p>
                <a href={whatsappLink(settings.whatsappNumber, "Hola, quiero consultar el costo y disponibilidad de envío de un pedido.")}
                  className="button mt-4 bg-[#606b35] text-white">Consultar por WhatsApp</a>
              </div>
            ) : (
              <div className="mt-6 flex items-start gap-3 rounded-xl bg-[#f6f1e5] p-4">
                <MapPin size={22} className="shrink-0 text-[#606b35]"/>
                <div className="min-w-0">
                  <strong>La Casa de los Primos</strong>
                  <p className="mt-1 break-words text-sm text-black/60">{settings.pickupAddress}</p>
                  {settings.pickupNotes && <p className="mt-2 whitespace-pre-line break-words text-sm text-black/60">{settings.pickupNotes}</p>}
                </div>
              </div>
            )}

            <label className="mt-6 block font-bold">
              Observaciones
              <textarea
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={e=>setNotes(e.target.value)}
                placeholder="Indicaciones adicionales para tu pedido..."
                className={inputClass}
              />
            </label>

          </section>

          <section className="checkout-section rounded-[2rem] bg-white p-6 shadow-soft md:p-8">

            <h2 className="flex items-center gap-3 text-2xl font-black">
              <CreditCard className="text-[#606b35]"/>
              Método de pago
            </h2>

            <div className="mt-6 space-y-4">

              <button
                type="button"
                aria-pressed={paymentMethod==="MERCADOPAGO"}
                onClick={()=>setPaymentMethod("MERCADOPAGO")}
                className={`checkout-payment flex w-full items-center gap-4 rounded-2xl border-2 p-5 text-left ${
                  paymentMethod==="MERCADOPAGO"
                    ? "border-[#606b35] bg-[#f6f1e5]"
                    : "border-black/10"
                }`}
              >
                <CreditCard
                  size={30}
                  className="shrink-0 text-[#606b35]"
                />
                <div className="flex-1">
                  <strong className="block">
                    Mercado Pago
                  </strong>
                  <span className="mt-1 block text-sm text-black/55">
                    {MP_ENABLED ? "Tarjetas de crédito y débito" : "Próximamente disponible"}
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
                    ? "border-[#606b35] bg-[#f6f1e5]"
                    : "border-black/10"
                }`}
              >
                <Landmark
                  size={30}
                  className="shrink-0 text-[#606b35]"
                />
                <div className="flex-1">
                  <strong className="block">
                    Transferencia bancaria
                  </strong>
                  <span className="mt-1 block text-sm font-bold text-[#606b35]">
                    10% de descuento
                  </span>
                </div>
                <span className="text-lg font-black text-[#606b35]">
                  {money(transferPrice(total))}
                </span>
              </button>

            </div>

            {paymentMethod==="TRANSFER" && (
              <div className="mt-5 rounded-xl bg-[#f6f1e5] p-4 text-sm text-[#3f4a22]">
                Ahorrás <strong>{money(discount)}</strong> pagando
                mediante transferencia bancaria.
              </div>
            )}

          </section>

        </fieldset>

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

                <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#e4e7d6]">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ShoppingBag
                      size={20}
                      className="text-[#606b35]"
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
              <div className="flex justify-between font-bold text-[#606b35]">
                <span>Descuento (10%)</span>
                <span>- {money(discount)}</span>
              </div>
            )}

            <div className="flex justify-between border-t pt-5 text-xl font-black">
              <span>{deliveryMethod==="PICKUP" ? "Total" : "Total sin envío"}</span>
              <span>{money(finalTotal)}</span>
            </div>

          </div>

          {pending && (
            <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              <strong>Intento de compra pendiente</strong>
              <p className="mt-2">
                Importe del intento: {money(pending.expectedTotal)}.
                Reintentá para recuperar su resultado sin duplicarlo.
              </p>
            </div>
          )}

          {!pending && exceedsOrderLimits && (
            <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900" role="status">
              Podés pedir hasta 10 unidades en total y 5 por variante. Para cantidades mayores, consultá por WhatsApp.
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle size={20} className="shrink-0"/>
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="button mt-6 w-full bg-[#606b35] text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin"/>
                Confirmando...
              </>
            ) : pending ? (
              "Reintentar confirmación"
            ) : paymentMethod === "TRANSFER" ? (
              "Confirmar pedido"
            ) : (
              "Pagar con Mercado Pago"
            )}
          </button>

          <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-black/50">
            <ShieldCheck size={16} className="shrink-0"/>
            {!(paymentMethod === "TRANSFER" ? CHECKOUT_ENABLED : MP_ENABLED)
              ? "Compra todavía no habilitada"
              : pending
                ? "Reintento seguro del pedido anterior"
                : deliveryMethod === "DELIVERY"
                  ? "Consultá el envío por WhatsApp"
                  : settingsStatus !== "ready"
                    ? "Comprobando configuración de entrega"
                    : !settings.pickupEnabled
                      ? "Retiro no disponible"
                      : !settings.contactEmail.trim()
                        ? "La tienda aún no configuró el correo de pedidos. Consultá por WhatsApp."
                        : paymentMethod === "MERCADOPAGO"
                        ? "Pagarás en el sitio seguro de Mercado Pago"
                        : settings.transferInstructionsEnabled
                          ? "Datos bancarios al confirmar el pedido"
                          : "Modo de prueba: no realizar pagos reales"}
          </div>

        </aside>

      </form>

    </main>
  );
}

