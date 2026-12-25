"use client";

import {
  useCallback,
  useEffect,
  useState
} from "react";

import {
  ClipboardList,
  RefreshCw,
  Search,
  X
} from "lucide-react";

import { formatPrice } from "./pricing";

type Status =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PREPARING"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";

type OrderItem = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: string | number;
  subtotal: string | number;
};

type Order = {
  id: string;
  number: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryMethod: "PICKUP" | "DELIVERY";
  paymentMethod: "TRANSFER" | "MERCADOPAGO" | null;
  mercadoPagoId?: string | null;
  mercadoPagoStatus?: string | null;
  address: string | null;
  notes: string | null;
  status: Status;
  subtotal: string | number;
  discountPercent: number;
  discountAmount: string | number;
  shippingCost: string | number;
  total: string | number;
  createdAt: string;
  items: OrderItem[];
};

type Metrics = {
  total: number;
  pending: number;
  paid: number;
  preparing: number;
  ready: number;
  delivered: number;
  cancelled: number;
};

type Props = {
  api: (
    path: string,
    options?: RequestInit
  ) => Promise<any>;
};

const labels: Record<Status, string> = {
  PENDING_PAYMENT: "Pendiente de pago",
  PAID: "Pagado",
  PREPARING: "En preparación",
  READY: "Listo",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado"
};

const colors: Record<Status, string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  PAID: "bg-green-100 text-green-800",
  PREPARING: "bg-blue-100 text-blue-800",
  READY: "bg-purple-100 text-purple-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800"
};

const actions: Partial<Record<
  Status,
  { status: Status; label: string }
>> = {
  PENDING_PAYMENT: {
    status: "PAID",
    label: "Confirmar transferencia"
  },
  PAID: {
    status: "PREPARING",
    label: "Iniciar preparación"
  },
  PREPARING: {
    status: "READY",
    label: "Marcar como listo"
  },
  READY: {
    status: "DELIVERED",
    label: "Confirmar entrega"
  }
};

const initialMetrics: Metrics = {
  total: 0,
  pending: 0,
  paid: 0,
  preparing: 0,
  ready: 0,
  delivered: 0,
  cancelled: 0
};

function money(value: string | number) {
  return formatPrice(Number(value));
}

function orderNumber(number: number) {
  return "#" + String(number).padStart(4, "0");
}

function date(value: string) {
  return new Date(value).toLocaleString("es-UY", {
    timeZone: "America/Montevideo",
    dateStyle: "short",
    timeStyle: "short"
  });
}

function payment(order: Order) {
  if (order.paymentMethod === "TRANSFER") {
    return "Transferencia";
  }

  if (order.paymentMethod === "MERCADOPAGO") {
    return "Mercado Pago";
  }

  return "Sin especificar";
}

function delivery(order: Order) {
  return order.deliveryMethod === "PICKUP"
    ? "Retiro en el local"
    : "Envío a domicilio";
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={
      "inline-block rounded-full px-3 py-1 " +
      "text-xs font-bold " + colors[status]
    }>
      {labels[status]}
    </span>
  );
}

export default function AdminOrders({
  api
}: Props) {

  const [orders, setOrders] = useState<Order[]>([]);
  const [metrics, setMetrics] =
    useState<Metrics>(initialMetrics);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] =
    useState<Status | "ALL">("ALL");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);

  const [selected, setSelected] =
    useState<Order | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => {
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {

    let active = true;

    async function load() {

      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        search: query,
        status: filter,
        page: String(page)
      });

      try {

        const [list, indicators] = await Promise.all([
          api("/orders/admin?" + params.toString()),
          api("/orders/admin/metrics")
        ]);

        if (!active) return;

        setOrders(list.orders);
        setTotal(list.total);
        setTotalPages(list.totalPages);
        setMetrics(indicators);

        if (page > Math.max(1, list.totalPages)) {
          setPage(Math.max(1, list.totalPages));
        }

      } catch (reason) {

        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "No se pudieron cargar los pedidos"
          );
        }

      } finally {

        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };

  }, [api, query, filter, page, revision]);

  async function openOrder(order: Order) {

    setError("");
    setMessage("");
    setSelected(order);

    try {

      const detail = await api(
        "/orders/admin/" + order.id
      );

      setSelected(current =>
        current?.id === order.id ? detail : current
      );

    } catch (reason) {

      setError(
        reason instanceof Error
          ? reason.message
          : "No se pudo cargar el detalle"
      );
    }
  }

  async function changeStatus(status: Status) {

    if (!selected || saving) return;

    const question =
      status === "CANCELLED"
        ? "¿Cancelar el pedido y devolver las unidades al stock?"
        : status === "PAID"
        ? "¿Verificaste que la transferencia fue recibida?"
        : "¿Confirmar el estado: " + labels[status] + "?";

    if (!window.confirm(question)) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {

      const updated = await api(
        "/orders/admin/" + selected.id + "/status",
        {
          method: "PATCH",
          body: JSON.stringify({ status })
        }
      );

      setSelected(updated);
      setMessage("Pedido actualizado correctamente.");
      refresh();

    } catch (reason) {

      setError(
        reason instanceof Error
          ? reason.message
          : "No se pudo actualizar el pedido"
      );

    } finally {

      setSaving(false);
    }
  }

  const indicators = [
    ["Pedidos totales", metrics.total],
    ["Pendientes de pago", metrics.pending],
    ["Pagados", metrics.paid],
    ["En preparación", metrics.preparing],
    ["Listos", metrics.ready],
    ["Entregados", metrics.delivered],
    ["Cancelados", metrics.cancelled]
  ] as const;

  const next = selected
    ? actions[selected.status]
    : undefined;

  return (

    <main className="min-h-screen bg-[#f2efe5] py-12">

      <div className="container">

        <div className="flex flex-wrap items-end justify-between gap-5">

          <div>
            <span className="eyebrow">
              Administración
            </span>

            <h1 className="display mt-2 text-5xl font-bold">
              Pedidos
            </h1>

            <p className="mt-3 text-black/55">
              Gestioná las compras de la tienda.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">



            <button
              onClick={refresh}
              disabled={loading}
              className="button border border-black/15 bg-white disabled:opacity-50"
            >
              <RefreshCw size={18}/>
              Actualizar
            </button>



          </div>

        </div>

        {error && !selected && (
          <p className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">

          {indicators.map(([label, value]) => (

            <div
              key={label}
              className="rounded-3xl bg-white p-5"
            >
              <p className="text-xs font-bold text-black/50">
                {label}
              </p>

              <strong className="mt-3 block text-3xl text-[#303216]">
                {value}
              </strong>
            </div>

          ))}

        </div>

        <section className="mt-8 overflow-hidden rounded-3xl bg-white">

          <div className="border-b p-6">

            <h2 className="flex items-center gap-2 text-2xl font-black">
              <ClipboardList size={24}/>
              Listado de pedidos
            </h2>

            <form
              onSubmit={event => {
                event.preventDefault();
                setPage(1);
                setQuery(search.trim());
                refresh();
              }}
              className="mt-5 flex flex-wrap gap-3"
            >

              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Cliente, teléfono, correo o número..."
                className="input min-w-0 flex-1"
              />

              <select
                value={filter}
                onChange={event => {
                  setFilter(event.target.value as Status | "ALL");
                  setPage(1);
                }}
                className="input w-full sm:w-auto"
              >

                <option value="ALL">
                  Todos los estados
                </option>

                {Object.entries(labels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}

              </select>

              <button className="button bg-[#77772f] text-white">
                <Search size={18}/>
                Buscar
              </button>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setQuery("");
                  setFilter("ALL");
                  setPage(1);
                  refresh();
                }}
                className="button border border-black/15 bg-white"
              >
                Limpiar
              </button>

            </form>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="bg-black/[.03] text-xs uppercase text-black/45">
                <tr>
                  {[
                    "Pedido",
                    "Cliente",
                    "Fecha",
                    "Pago",
                    "Entrega",
                    "Total",
                    "Estado",
                    ""
                  ].map((label, index) => (
                    <th key={index} className="p-4">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>

                {orders.map(order => (

                  <tr
                    key={order.id}
                    className="border-t hover:bg-[#f7f1df]/50"
                  >

                    <td className="p-4 font-black">
                      {orderNumber(order.number)}
                    </td>

                    <td className="p-4">
                      <strong>{order.customerName}</strong>
                      <span className="block text-xs text-black/50">
                        {order.customerPhone}
                      </span>
                    </td>

                    <td className="whitespace-nowrap p-4 text-sm">
                      {date(order.createdAt)}
                    </td>

                    <td className="p-4 text-sm">
                      {payment(order)}
                    </td>

                    <td className="p-4 text-sm">
                      {delivery(order)}
                    </td>

                    <td className="whitespace-nowrap p-4 font-black">
                      {money(order.total)}
                    </td>

                    <td className="p-4">
                      <StatusBadge status={order.status}/>
                    </td>

                    <td className="p-4">
                      <button
                        onClick={() => void openOrder(order)}
                        className="whitespace-nowrap font-bold text-[#77772f]"
                      >
                        Ver detalle
                      </button>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

            {loading && (
              <p className="p-10 text-center text-black/50">
                Cargando pedidos...
              </p>
            )}

            {!loading && !error && !orders.length && (
              <div className="p-12 text-center">
                <ClipboardList
                  size={44}
                  className="mx-auto text-[#77772f]"
                />
                <h3 className="mt-4 text-xl font-bold">
                  No hay pedidos
                </h3>
                <p className="mt-2 text-sm text-black/50">
                  Los pedidos que coincidan con la búsqueda aparecerán aquí.
                </p>
              </div>
            )}

          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t p-5">

            <span className="text-sm text-black/50">
              {total} pedidos encontrados
            </span>

            <div className="flex items-center gap-3">

              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage(value => value - 1)}
                className="button border disabled:opacity-40"
              >
                Anterior
              </button>

              <span className="text-sm font-bold">
                {page} / {Math.max(1, totalPages)}
              </span>

              <button
                disabled={page >= totalPages || loading}
                onClick={() => setPage(value => value + 1)}
                className="button border disabled:opacity-40"
              >
                Siguiente
              </button>

            </div>

          </div>

        </section>

      </div>

      {selected && (

        <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/50 p-4">

          <section
            role="dialog"
            aria-modal="true"
            aria-label="Detalle del pedido"
            className="my-8 w-full max-w-3xl rounded-[2rem] bg-[#fffbed] p-6 shadow-2xl sm:p-8"
          >

            <div className="flex items-start justify-between gap-3">

              <div>

                <span className="eyebrow">
                  Detalle de compra
                </span>

                <h2 className="mt-2 text-3xl font-black">
                  Pedido {orderNumber(selected.number)}
                </h2>

                <p className="mt-2 text-sm text-black/50">
                  {date(selected.createdAt)}
                </p>

                <div className="mt-3">
                  <StatusBadge status={selected.status}/>
                  {selected.paymentMethod === "MERCADOPAGO" && <div className="text-sm mt-2">
                    Mercado Pago: {selected.mercadoPagoStatus || "Sin verificar"}
                    {selected.mercadoPagoStatus === "REVIEW" && <p className="text-red-700 font-bold">Revisá el pago en Mercado Pago antes de preparar.</p>}
                    {selected.mercadoPagoId && <p className="break-all text-xs text-black/60">{selected.mercadoPagoId}</p>}
                  </div>}
                </div>

              </div>

              <button
                disabled={saving}
                onClick={() => {
                  setSelected(null);
                  setError("");
                  setMessage("");
                }}
                aria-label="Cerrar detalle"
                className="rounded-full p-2 hover:bg-black/5"
              >
                <X/>
              </button>

            </div>

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">
                {error}
              </p>
            )}

            {message && (
              <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-800">
                {message}
              </p>
            )}

            <div className="mt-6 grid gap-4 sm:grid-cols-2">

              <div className="rounded-2xl bg-white p-5">

                <h3 className="font-black">
                  Datos del cliente
                </h3>

                <p className="mt-3 font-bold">
                  {selected.customerName}
                </p>

                <a
                  href={"tel:" + selected.customerPhone}
                  className="mt-1 block text-[#77772f]"
                >
                  {selected.customerPhone}
                </a>

                <p className="mt-1 break-all text-sm">
                  {selected.customerEmail || "Sin correo"}
                </p>

              </div>

              <div className="rounded-2xl bg-white p-5">

                <h3 className="font-black">
                  Pago y entrega
                </h3>

                <p className="mt-3">
                  {payment(selected)}
                </p>

                <p className="mt-1">
                  {delivery(selected)}
                </p>

                {selected.address && (
                  <p className="mt-2 text-sm">
                    {selected.address}
                  </p>
                )}

              </div>

            </div>

            {selected.notes && (
              <div className="mt-4 rounded-2xl bg-white p-5">
                <h3 className="font-black">
                  Observaciones
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm">
                  {selected.notes}
                </p>
              </div>
            )}

            <div className="mt-5 rounded-2xl bg-white p-5">

              <h3 className="text-lg font-black">
                Productos del pedido
              </h3>

              <div className="mt-4 divide-y">

                {selected.items.map(item => (

                  <div
                    key={item.id}
                    className="flex justify-between gap-3 py-4"
                  >

                    <div>
                      <strong>{item.name}</strong>
                      <p className="text-sm text-black/50">
                        {item.quantity} x {money(item.unitPrice)}
                      </p>
                    </div>

                    <strong className="whitespace-nowrap">
                      {money(item.subtotal)}
                    </strong>

                  </div>

                ))}

              </div>

              <div className="mt-3 space-y-3 border-t pt-4">

                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <strong>{money(selected.subtotal)}</strong>
                </div>

                {Number(selected.discountAmount) > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span>
                      Descuento ({selected.discountPercent}%)
                    </span>
                    <strong>
                      -{money(selected.discountAmount)}
                    </strong>
                  </div>
                )}

                <div className="flex justify-between">
                  <span>Envío</span>
                  <strong>
                    {selected.deliveryMethod === "PICKUP"
                      ? "Gratis"
                      : money(selected.shippingCost)}
                  </strong>
                </div>

                <div className="flex justify-between border-t pt-4 text-xl font-black">
                  <span>Total</span>
                  <span>{money(selected.total)}</span>
                </div>

              </div>

            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">

              {selected.status === "PENDING_PAYMENT" &&
               (selected.paymentMethod === "TRANSFER" || (selected.paymentMethod === "MERCADOPAGO" && ["created", "action_required"].includes(selected.mercadoPagoStatus || ""))) && (

                <button
                  disabled={saving}
                  onClick={() => void changeStatus("CANCELLED")}
                  className="button border border-red-200 bg-red-50 text-red-700 disabled:opacity-50"
                >
                  Cancelar pedido
                </button>

              )}

              {next &&
               (selected.paymentMethod !== "MERCADOPAGO" || selected.mercadoPagoStatus === "processed") &&
               (
                 next.status !== "PAID" ||
                 selected.paymentMethod === "TRANSFER"
               ) && (

                <button
                  disabled={saving}
                  onClick={() => void changeStatus(next.status)}
                  className="button bg-[#77772f] text-white disabled:opacity-50"
                >
                  {saving ? "Guardando..." : next.label}
                </button>

              )}

              {!next && (
                <p className="text-sm font-bold text-black/50">
                  Este pedido se encuentra finalizado.
                </p>
              )}

            </div>

          </section>

        </div>

      )}

    </main>

  );
}

