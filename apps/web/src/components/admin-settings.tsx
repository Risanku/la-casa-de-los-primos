"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Banknote, Truck, MessageCircle, Save, AlertCircle, CheckCircle2, Mail, RefreshCw } from "lucide-react";
import { type PublicStoreSettings } from "./store-settings";

type SettingsForm = PublicStoreSettings & {
  bankName: string;
  bankAccountHolder: string;
  bankAccountNumber: string;
  bankAccountType: string;
  transferNotes: string;
};
type EmailStatus = {
  mode: "preview" | "smtp";
  smtpConfigured: boolean;
  counts: { status: string; _count: { _all: number } }[];
  recent: { id: string; kind: string; recipient: string; subject: string; body: string; status: string; attempts: number; order: { number: number } }[];
};
const emailLabels: Record<string, string> = {
  PREVIEW: "Prueba (no enviado)", QUEUED: "Pendiente", SENDING: "Enviando", SENT: "Aceptado por SMTP", FAILED: "Error de envío"
};
type Props = { api: (path: string, options?: RequestInit) => Promise<any> };
const inputClass = "mt-2 w-full rounded-xl border border-black/15 bg-white px-3 py-3 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#77772f]/30";

function Field({label, children}: {label: string; children: ReactNode}) {
  return <label className="block min-w-0 text-sm font-bold">{label}{children}</label>;
}
function Toggle({ label, description, checked, onChange }: {
  label: string; description: string; checked: boolean; onChange: (checked: boolean) => void
}) {
  return <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-black/10 bg-[#f7f5ed] p-4">
    <span className="min-w-0"><strong className="block text-sm">{label}</strong><span className="mt-1 block text-xs leading-relaxed text-black/55">{description}</span></span>
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[#77772f]"/>
  </label>;
}

export default function AdminSettings({ api }: Props) {
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [savedLive, setSavedLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [emailStatus, setEmailStatus] = useState<EmailStatus | null>(null);
  const [emailError, setEmailError] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);

  async function refreshEmails() {
    setEmailBusy(true);
    setEmailError("");
    try {
      setEmailStatus(await api("/settings/admin/email-status"));
    } catch {
      setEmailError("No se pudo consultar el estado de los correos.");
    } finally {
      setEmailBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    api("/settings/admin")
      .then((data: SettingsForm) => {
        if (active) { setForm(data); setSavedLive(data.transferInstructionsEnabled); }
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "No se pudo cargar la configuración."); });
    api("/settings/admin/email-status")
      .then((data: EmailStatus) => { if (active) setEmailStatus(data); })
      .catch(() => { if (active) setEmailError("No se pudo consultar el estado de los correos."); });
    return () => { active = false; };
  }, [api]);

  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => {
    setForm(current => current ? {...current, [key]: value} : current);
    setNotice("");
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || busy) return;
    if (form.transferInstructionsEnabled && !savedLive &&
        !window.confirm("¿Habilitar instrucciones de transferencia reales? Los nuevos pedidos confirmados mostrarán estos datos bancarios.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated: SettingsForm = await api("/settings/admin", { method: "PATCH", body: JSON.stringify(form) });
      setForm(updated);
      setSavedLive(updated.transferInstructionsEnabled);
      setNotice("Configuración guardada correctamente.");
      window.dispatchEvent(new Event("store-settings-updated"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar la configuración.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="min-h-screen bg-[#f2efe5] py-8 sm:py-12">
    <div className="container max-w-5xl">
      <span className="eyebrow">Administración</span>
      <h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Configuración</h1>
      <p className="mt-2 text-sm text-black/55">Datos comerciales, opciones de entrega y cobros de la tienda.</p>

      {error && <div role="alert" className="mt-5 flex gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={19} className="shrink-0"/>{error}</div>}
      {notice && <div role="status" className="mt-5 flex gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-800"><CheckCircle2 size={19} className="shrink-0"/>{notice}</div>}
      {!form ? <p className="mt-8 text-sm text-black/55">{error ? "Recargá la página para reintentar." : "Cargando configuración..."}</p> : (
        <form onSubmit={save} className="mt-6">
          <fieldset disabled={busy} className="space-y-5">
            <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="flex items-center gap-2 text-xl font-black"><MessageCircle className="text-[#77772f]"/> Datos comerciales</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="WhatsApp comercial">
                  <input required type="tel" maxLength={40} value={form.whatsappNumber} onChange={e=>set("whatsappNumber", e.target.value)} className={inputClass} placeholder="59892188981"/>
                </Field>
                <Field label="Correo de contacto y nuevos pedidos">
                  <input required type="email" maxLength={254} value={form.contactEmail} onChange={e=>set("contactEmail", e.target.value)} className={inputClass} placeholder="correo@ejemplo.com"/>
                  <span className="mt-2 block text-xs font-normal text-black/60">Podés usar un Gmail u otra casilla. Se muestra como contacto de la tienda y recibe el aviso de cada pedido.</span>
                </Field>
                <Field label="Instagram">
                  <input required type="url" maxLength={200} value={form.instagramUrl} onChange={e=>set("instagramUrl", e.target.value)} className={inputClass}/>
                </Field>
              </div>
            </section>

            <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="flex items-center gap-2 text-xl font-black"><Truck className="text-[#77772f]"/> Entregas y retiros</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Toggle label="Retiro en el local" description="Permite confirmar pedidos para retirar sin costo de envío."
                  checked={form.pickupEnabled} onChange={v=>set("pickupEnabled",v)}/>
                <Toggle label="Consultar envío" description="Muestra la consulta por WhatsApp. No habilita pedidos con envío ni cobra flete."
                  checked={form.deliveryConsultationEnabled} onChange={v=>set("deliveryConsultationEnabled",v)}/>
              </div>
              <div className="mt-5 space-y-4">
                <Field label="Dirección de retiro">
                  <input required={form.pickupEnabled} maxLength={300} value={form.pickupAddress} onChange={e=>set("pickupAddress",e.target.value)} className={inputClass}/>
                </Field>
                <Field label="Horarios o indicaciones de retiro">
                  <textarea rows={2} maxLength={1000} value={form.pickupNotes} onChange={e=>set("pickupNotes",e.target.value)} className={inputClass} placeholder="Opcional"/>
                </Field>
                <Field label="Información sobre envíos">
                  <textarea rows={2} maxLength={1000} value={form.deliveryNotes} onChange={e=>set("deliveryNotes",e.target.value)} className={inputClass}/>
                </Field>
              </div>
            </section>

            <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="flex items-center gap-2 text-xl font-black"><Banknote className="text-[#77772f]"/> Transferencia bancaria</h2>
              <p className="mt-2 text-sm text-black/55">Cuenta en pesos uruguayos (UYU). No ingreses contraseñas, PIN ni claves bancarias.</p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Banco">
                  <input required={form.transferInstructionsEnabled} maxLength={100} value={form.bankName} onChange={e=>set("bankName",e.target.value)} className={inputClass}/>
                </Field>
                <Field label="Titular de la cuenta">
                  <input required={form.transferInstructionsEnabled} maxLength={150} value={form.bankAccountHolder} onChange={e=>set("bankAccountHolder",e.target.value)} className={inputClass}/>
                </Field>
                <Field label="Número de cuenta (y sucursal si corresponde)">
                  <input required={form.transferInstructionsEnabled} maxLength={100} value={form.bankAccountNumber} onChange={e=>set("bankAccountNumber",e.target.value)} className={inputClass}/>
                </Field>
                <Field label="Tipo de cuenta (opcional)">
                  <input maxLength={80} value={form.bankAccountType} onChange={e=>set("bankAccountType",e.target.value)} className={inputClass} placeholder="Caja de ahorro, cuenta corriente..."/>
                </Field>
              </div>
              <div className="mt-5">
                <Field label="Indicaciones adicionales para pagar">
                  <textarea rows={3} maxLength={1000} value={form.transferNotes} onChange={e=>set("transferNotes",e.target.value)} className={inputClass} placeholder="Opcional"/>
                </Field>
              </div>
              <div className="mt-5">
                <Toggle label="Mostrar instrucciones de transferencia reales" description="Activá únicamente cuando esté lista la cuenta para recibir pagos. Se muestran después de confirmar pedidos; no se realiza ningún cobro automático."
                  checked={form.transferInstructionsEnabled} onChange={v=>set("transferInstructionsEnabled",v)}/>
              </div>
              {!form.transferInstructionsEnabled && <p className="mt-3 text-sm font-bold text-amber-800">Modo de prueba: los pedidos no solicitan transferir dinero.</p>}
            </section>
          </fieldset>

          <section className="mt-5 rounded-3xl bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-xl font-black"><Mail className="text-[#77772f]"/> Correos de pedidos</h2>
              <button type="button" onClick={refreshEmails} disabled={emailBusy} className="flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2 text-sm font-bold disabled:opacity-50"><RefreshCw size={16}/>{emailBusy ? "Consultando..." : "Actualizar"}</button>
            </div>
            {emailError && <p role="alert" className="mt-3 text-sm text-red-700">{emailError}</p>}
            {!emailStatus ? <p className="mt-4 text-sm text-black/60">Sin datos de notificaciones.</p> : <>
              <p className={"mt-4 rounded-xl p-3 text-sm font-bold " + (emailStatus.mode === "preview" || !emailStatus.smtpConfigured ? "bg-amber-50 text-amber-900" : "bg-green-50 text-green-800")}>
                {emailStatus.mode === "preview" ? "Modo de prueba: se guardan los dos correos, pero no se envían a nadie." : emailStatus.smtpConfigured ? "SMTP habilitado. Los avisos se procesan automáticamente." : "SMTP habilitado, pero faltan datos del servidor. Los avisos quedan pendientes."}
              </p>
              <p className="mt-3 text-sm text-black/55">El servidor de correo se configura de forma privada en el backend. Los pedidos de prueba no se enviarán al habilitar SMTP.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {emailStatus.counts.map(c => <span key={c.status} className="rounded-full bg-[#f7f5ed] px-3 py-1 text-xs font-bold">{emailLabels[c.status] || c.status}: {c._count._all}</span>)}
              </div>
              <div className="mt-4 divide-y divide-black/10">
                {emailStatus.recent.length === 0 && <p className="text-sm text-black/55">Todavía no hay avisos de pedidos.</p>}
                {emailStatus.recent.map(item => <details key={item.id} className="py-3">
                  <summary className="cursor-pointer list-inside text-sm font-bold break-words">
                    #{item.order.number} · {item.kind === "CUSTOMER" ? "Cliente" : "Tienda"} · {emailLabels[item.status] || item.status}
                    <span className="ml-2 font-normal text-black/60">{item.recipient}</span>
                  </summary>
                  <div className="mt-3 rounded-xl bg-[#f7f5ed] p-4 text-sm">
                    <p className="font-bold break-words">{item.subject}</p>
                    <p className="mt-3 whitespace-pre-wrap break-words">{item.body}</p>
                    <p className="mt-3 text-xs text-black/50">Intentos de envío: {item.attempts}</p>
                  </div>
                </details>)}
              </div>
            </>}
          </section>
          <div className="mt-5 flex justify-end">
            <button disabled={busy} type="submit" className="button w-full bg-[#303216] text-white disabled:opacity-50 sm:w-auto"><Save size={18}/>{busy ? "Guardando..." : "Guardar configuración"}</button>
          </div>
        </form>
      )}
    </div>
  </main>;
}
