import Image from "next/image";
import HomeCarousel from "../components/home-carousel";
import FeaturedProductsCarousel from "../components/featured-products-carousel";
import { StoreContactLink } from "../components/store-settings";
import { ArrowRight, Bone, Check, Clock3, Download, Heart, Home, ShieldCheck, Sparkles, Trees } from "lucide-react";

const gallery = [
  { src: "/images/small-dogs.webp", alt: "Grupo de perros chicos en el jardín", tall: true },
  { src: "/images/large-pool.webp", alt: "Perros grandes disfrutando la piscina", tall: false },
  { src: "/images/large-dogs.webp", alt: "Perros grandes en el predio", tall: true },
  { src: "/images/small-pool.webp", alt: "Perros chicos jugando en la piscina", tall: false },
  { src: "/images/birthday-small.webp", alt: "Festejo de cumpleaños canino", tall: false },
  { src: "/images/large-group.webp", alt: "Grupo de perros grandes en La Casa de los Primos", tall: true },
];

export default function HomePage() {
  return (
    <main className="public-home">
      <HomeCarousel />
      <FeaturedProductsCarousel />

      <section className="border-b border-black/10 bg-white">
        <div className="home-benefits container grid gap-7 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Trees, title: "5.000 m²", text: "Terreno cercado y seguro" },
            { icon: Home, title: "Sin jaulas", text: "Descanso dentro del hogar" },
            { icon: ShieldCheck, title: "Cupos cuidados", text: "Atención para cada huésped" },
            { icon: Heart, title: "Ambiente familiar", text: "Juego, descanso y socialización" },
          ].map(({ icon: Icon, title, text }) => <div key={title} className="flex items-center gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#606b35]/10 text-[#606b35]"><Icon size={23} /></span><div><strong className="block text-lg">{title}</strong><span className="text-sm text-black/55">{text}</span></div></div>)}
        </div>
      </section>

      <section id="servicios" className="container py-24">
        <div className="max-w-3xl"><span className="eyebrow">Nuestros servicios</span><h2 className="display mt-4 text-5xl font-bold md:text-6xl">Cuidado que se siente como en casa</h2><p className="mt-5 max-w-2xl text-lg leading-8 text-black/60">Cada perro tiene su personalidad y sus tiempos. Organizamos los grupos y los espacios para que su estadía sea segura, natural y feliz.</p><a href="/folleto-la-casa-de-los-primos.pdf" download="Folleto_La_Casa_de_los_Primos.pdf" className="button mt-6 border border-[#606b35] text-[#606b35] hover:bg-[#e4e7d6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#606b35]"><Download size={18} aria-hidden="true" /> Descargar folleto PDF</a></div>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {[
            { icon: Home, title: "Guardería y día de campo", text: "Una jornada de recreación, actividad y socialización. Incluye traslado de ida y vuelta según disponibilidad de zona y recorrido; también podés traerlo y retirarlo directamente.", message: "Hola, quiero consultar por la guardería y día de campo." },
            { icon: Heart, title: "Hotel canino", text: "Estadías en un ambiente familiar, con descanso dentro del hogar, camitas y compañía. Sin jaulas ni caniles.", message: "Hola, quiero consultar disponibilidad y precio para el hotel canino." },
            { icon: Sparkles, title: "Planes mensuales", text: "Planes bonificados de dos o tres días fijos por semana. Para mayor frecuencia, consultanos. Los días y la zona se acuerdan al contratar.", message: "Hola, quiero conocer los planes mensuales de guardería." },
          ].map(({ icon: Icon, title, text, message }) => <article key={title} className="rounded-[2rem] bg-white p-8 shadow-soft"><Icon className="text-[#606b35]" size={34} /><h3 className="mt-6 text-2xl font-black">{title}</h3><p className="mt-3 min-h-28 leading-7 text-black/60">{text}</p><StoreContactLink message={message} className="mt-7 inline-flex items-center gap-2 font-black text-[#606b35]">Consultar disponibilidad <ArrowRight size={17} /></StoreContactLink></article>)}
        </div>
      </section>

      <section id="nosotros" className="bg-[#3f4a22] py-24 text-[#f6f1e5]">
        <div className="container grid items-center gap-14 lg:grid-cols-[.95fr_1.05fr]">
          <div className="home-about-image relative min-h-[590px] overflow-hidden rounded-[3rem]"><Image src="/images/small-group.webp" alt="Perros chicos en el jardín" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 45vw" /></div>
          <div><span className="eyebrow text-[#d4ddbc]">Quiénes somos</span><h2 className="display mt-4 text-5xl font-bold md:text-6xl">No recibimos huéspedes. Recibimos primos.</h2><p className="mt-6 text-lg leading-8 text-white/75">Somos Axel y Camila, junto a nuestros inseparables compañeros Aslan y Donna. Contamos con 7 años de trayectoria dedicados al cuidado, bienestar y atención de perros.</p><p className="mt-5 text-lg leading-8 text-white/75">En nuestro predio completamente cercado de 5.000 m² contamos con patios separados por tamaño, amplios espacios verdes, piscinas y habitaciones climatizadas dentro del hogar. Organizamos los grupos según tamaño, carácter y necesidades, con atención personalizada y supervisión constante, sin caniles ni jaulas.</p><div className="mt-9 grid gap-4 sm:grid-cols-2"><p className="flex gap-3"><ShieldCheck className="shrink-0 text-[#d4ddbc]" /> Supervisión y cuidado</p><p className="flex gap-3"><Bone className="shrink-0 text-[#d4ddbc]" /> Rutinas personalizadas</p><p className="flex gap-3"><Trees className="shrink-0 text-[#d4ddbc]" /> Naturaleza y espacio</p><p className="flex gap-3"><Heart className="shrink-0 text-[#d4ddbc]" /> Trato cercano y familiar</p></div></div>
        </div>
      </section>

      <section className="container py-24">
        <div className="grid gap-12 lg:grid-cols-[.85fr_1.15fr]">
          <div><span className="eyebrow">Antes de venir</span><h2 className="display mt-4 text-5xl font-bold">Condiciones para cuidar a todos</h2><p className="mt-5 text-lg leading-8 text-black/60">Para mantener una convivencia segura y positiva, cada nuevo primo debe cumplir algunas condiciones básicas.</p><StoreContactLink message={"Hola, quisiera solicitar el formulario de ingreso."} className="button mt-8 bg-[#3f4a22] text-white">Solicitar formulario de ingreso <ArrowRight size={18} /></StoreContactLink></div>
          <div className="rounded-[2.5rem] bg-[#e4e7d6] p-8 md:p-10"><ul className="space-y-5">{[
            "Ser ampliamente sociable con otros perros y personas.",
            "Los machos mayores de un año deben estar castrados. Las hembras no deben estar en celo ni gestando.",
            "Tener vacunas al día, incluida la vacuna contra la tos de las perreras.",
            "Contar con desparasitación interna y externa vigente.",
            "Traer el alimento con las cantidades indicadas.",
          ].map((condition) => <li key={condition} className="flex gap-4 text-lg leading-7"><span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-[#606b35] text-white"><Check size={16} /></span>{condition}</li>)}</ul></div>
        </div>
      </section>

      <section className="bg-[#e4e7d6] py-24">
        <div className="container">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end"><div className="max-w-3xl"><span className="eyebrow">Un día con los primos</span><h2 className="display mt-4 text-5xl font-bold md:text-6xl">Mucho espacio para jugar, compartir y descansar</h2></div><StoreContactLink channel="instagram" className="button border border-black/15 bg-white">Ver Instagram <ArrowRight size={18} /></StoreContactLink></div>
          <div className="home-gallery mt-12 grid auto-rows-[220px] grid-cols-2 gap-4 md:grid-cols-3 md:auto-rows-[280px]">{gallery.map((photo) => <div key={photo.src} className={`relative overflow-hidden rounded-[1.7rem] ${photo.tall ? "row-span-2" : ""}`}><Image src={photo.src} alt={photo.alt} fill className="object-cover transition duration-500 hover:scale-105" sizes="(max-width: 768px) 50vw, 33vw" /></div>)}</div>
        </div>
      </section>

      <section id="tarifas" className="container py-24">
        <div className="text-center"><span className="eyebrow">Tarifas de referencia</span><h2 className="display mt-4 text-5xl font-bold">Elegí el cuidado que necesitan</h2><p className="mx-auto mt-5 max-w-2xl leading-7 text-black/60">Valores informados por el establecimiento. Consultá disponibilidad y confirmación del precio antes de coordinar.</p></div>
        <div className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 xl:grid-cols-4">{[
          { name: "Hotel", price: "$950", unit: "por noche", detail: "Check-in de 15:00 a 16:00. Check-out hasta las 12:00. Traslado: $200 por viaje.", message: "Hola, quiero consultar disponibilidad para el hotel canino." },
          { name: "Guardería", price: "$800", unit: "por jornada", detail: "Traslado de ida y vuelta incluido en vehículo cerrado, sujeto a zona y recorrido.", message: "Hola, quiero consultar por una jornada de guardería." },
          { name: "Plan mensual · 2 días por semana", price: "$5.900", unit: "por mes", detail: "Dos días fijos por semana. Traslado incluido según zona y recorrido.", message: "Hola, quiero consultar por el plan mensual de guardería de 2 días por semana." },
          { name: "Plan mensual · 3 días por semana", price: "$8.100", unit: "por mes", detail: "Tres días fijos por semana. Traslado incluido según zona y recorrido.", message: "Hola, quiero consultar por el plan mensual de guardería de 3 días por semana." },
        ].map((rate) => <article key={rate.name} className="flex flex-col rounded-[2rem] bg-white p-6 shadow-soft"><h3 className="min-h-14 text-xl font-black">{rate.name}</h3><strong className="display mt-5 block text-4xl text-[#606b35]">{rate.price}</strong><span className="mt-1 block text-sm font-bold uppercase tracking-wider text-black/45">{rate.unit}</span><p className="mt-6 flex-1 leading-7 text-black/60">{rate.detail}</p><StoreContactLink message={rate.message} className="button mt-5 w-full bg-[#606b35] text-white">Consultar</StoreContactLink></article>)}</div>
        <div className="mx-auto mt-6 flex max-w-5xl flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white/60 p-5 text-sm text-black/60 sm:flex-row sm:items-center"><span className="flex items-center gap-2"><Clock3 size={18} /> No se reciben ni entregan perros después de las 19:00.</span><span>Hotel: ingreso anticipado o salida después de las 12:00, media jornada de guardería extra.</span></div>
        <div className="mx-auto mt-8 grid max-w-6xl gap-5 md:grid-cols-2">
          <article className="rounded-[2rem] bg-[#e4e7d6] p-7">
            <h3 className="display text-2xl font-bold">Condiciones de los planes mensuales</h3>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-black/70">
              <li>El abono se realiza por adelantado, entre el 1 y el 10 de cada mes.</li>
              <li>Los días asignados no son intercambiables, recuperables ni reembolsables.</li>
              <li>El traslado incluido depende de la zona y de los recorridos establecidos.</li>
              <li>Los días y la zona de servicio se acuerdan al contratar el plan.</li>
            </ul>
            <p className="mt-4 text-sm">Para mayor frecuencia de asistencia, consultá con nosotros.</p>
          </article>
          <article className="rounded-[2rem] bg-[#e4e7d6] p-7">
            <h3 className="display text-2xl font-bold">Condiciones y formas de pago del servicio</h3>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-black/70">
              <li>Los horarios de traslado se coordinan previamente, con una tolerancia máxima de 10 minutos.</li>
              <li>Cancelaciones con al menos 24 horas de anticipación; de lo contrario, se abona la jornada reservada.</li>
              <li>Efectivo, transferencia bancaria o tarjeta de crédito a través de Mercado Pago (+ comisiones).</li>
              <li>Hotel: al check-in. Guardería diaria: por jornada. Guardería mensual: del 1 al 10 de cada mes, por adelantado.</li>
            </ul>
          </article>
        </div>
      </section>

      <section id="contacto" className="container pb-24"><div className="rounded-[3rem] bg-white p-10 text-center shadow-soft md:p-20"><h2 className="display text-5xl font-bold">¿Querés que sea parte de la familia?</h2><p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-black/60">Contanos sobre tu perro y las fechas que necesitás. Te respondemos por WhatsApp para coordinar disponibilidad y adaptación.</p><StoreContactLink message={"Hola, quiero contarles sobre mi perro y consultar disponibilidad."} className="button mt-8 bg-[#606b35] text-white">Hablar por WhatsApp <ArrowRight size={18} /></StoreContactLink></div></section>
    </main>
  );
}
