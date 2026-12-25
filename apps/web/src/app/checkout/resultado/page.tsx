import Link from "next/link";

export default function PaymentReturn() {
  return (
    <main className="container min-h-[65vh] py-16 text-center">
      <div className="mx-auto max-w-xl rounded-[2rem] bg-white p-8 shadow-soft">
        <h1 className="display text-3xl font-bold">Volviste de Mercado Pago</h1>
        <p className="mt-4 text-black/60">Verificaremos el pago con Mercado Pago. Si fue acreditado, recibirás la confirmación por correo. No hagas otro pago sin consultar el estado de tu pedido.</p>
        <Link href="/checkout" className="button mt-6 bg-[#606b35] text-white">Consultar mi pedido</Link>
        <Link href="/tienda" className="mt-4 block underline">Volver a la tienda</Link>
      </div>
    </main>
  );
}
