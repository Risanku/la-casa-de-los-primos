import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bone, Check, Clock3, Heart, Home, MapPin, ShieldCheck, Sparkles, Trees } from "lucide-react";

const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "59899000000";
const wa = (message: string) => `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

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
    <main>
      <section className="relative isolate min-h-[760px] overflow-hidden bg-[#303216] text-[#fffbed]">
        <Image src="/images/hero-dogs.webp" alt="Perros grandes compartiendo una jornada en La Casa de los Primos" fill priority className="object-cover object-center" sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#252711]/95 via-[#303216]/72 to-[#303216]/10" />
        <div className="container relative flex min-h-[760px] items-center py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/15 px-4 py-2 text-sm font-bold backdrop-blur"><MapPin size={16} /> Montevideo · 5.000 m² para disfrutar</span>
            <h1 className="display mt-7 text-6xl font-bold leading-[.94] md:text-8xl">Donde cada perro se siente parte de la familia.</h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-white/85 md:text-xl">Hotel y guardería canina en un entorno amplio, seguro y familiar. Sin jaulas ni caniles, con espacios adaptados para perros chicos y grandes.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href={wa("Hola, quiero consultar disponibilidad para mi perro.")} className="button bg-[#fffbed] text-[#303216]">Consultar disponibilidad <ArrowRight size={18} /></a>
              <Link href="/tienda" className="button border border-white/35 bg-white/10 text-white backdrop-blur">Visitar la tienda</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-black/10 bg-white">
        <div className="container grid gap-7 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Trees, title: "5.000 m²", text: "Terreno cercado y seguro" },
            { icon: Home, title: "Sin jaulas", text: "Descanso dentro del hogar" },
            { icon: ShieldCheck, title: "Cupos cuidados", text: "Atención para cada huésped" },
            { icon: Heart, title: "Ambiente familiar", text: "Juego, descanso y socialización" },
          ].map(({ icon: Icon, title, text }) => <div key={title} className="flex items-center gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#77772f]/10 text-[#77772f]"><Icon size={23} /></span><div><strong className="block text-lg">{title}</strong><span className="text-sm text-black/55">{text}</span></div></div>)}
        </div>
      </section>

      <section id="servicios" className="container py-24">
        <div className="max-w-3xl"><span className="eyebrow">Nuestros servicios</span><h2 className="display mt-4 text-5xl font-bold md:text-6xl">Cuidado que se siente como en casa</h2><p className="mt-5 max-w-2xl text-lg leading-8 text-black/60">Cada perro tiene su personalidad y sus tiempos. Organizamos los grupos y los espacios para que su estadía sea segura, natural y feliz.</p></div>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {[
            { icon: Home, title: "Guardería y día de campo", text: "Jornadas de juego, descanso y socialización. Llegan durante la mañana y regresan a casa por la tarde.", message: "Hola, quiero consultar por la guardería y día de campo." },
            { icon: Heart, title: "Hotel canino", text: "Estadías en un ambiente familiar, con descanso dentro del hogar, camitas y compañía. Sin jaulas ni caniles.", message: "Hola, quiero consultar disponibilidad y precio para el hotel canino." },
            { icon: Sparkles, title: "Planes mensuales", text: "Opciones bonificadas para asistir dos, tres o más veces por semana, con días y zona previamente coordinados.", message: "Hola, quiero conocer los planes mensuales de guardería." },
          ].map(({ icon: Icon, title, text, message }) => <article key={title} className="rounded-[2rem] bg-white p-8 shadow-soft"><Icon className="text-[#77772f]" size={34} /><h3 className="mt-6 text-2xl font-black">{title}</h3><p className="mt-3 min-h-28 leading-7 text-black/60">{text}</p><a href={wa(message)} className="mt-7 inline-flex items-center gap-2 font-black text-[#77772f]">Consultar precio <ArrowRight size={17} /></a></article>)}
        </div>
      </section>

      <section id="nosotros" className="bg-[#303216] py-24 text-[#fffbed]">
        <div className="container grid items-center gap-14 lg:grid-cols-[.95fr_1.05fr]">
          <div className="relative min-h-[590px] overflow-hidden rounded-[3rem]"><Image src="/images/small-group.webp" alt="Perros chicos en el jardín" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 45vw" /></div>
          <div><span className="eyebrow text-[#c8c879]">Quiénes somos</span><h2 className="display mt-4 text-5xl font-bold md:text-6xl">No recibimos huéspedes. Recibimos primos.</h2><p className="mt-6 text-lg leading-8 text-white/75">La familia está formada por Aslan, un golden amigable y juguetón; Donna, una bulldog inglesa de personalidad seria pero muy compañera; Axel, dedicado al cuidado y bienestar de los peludos; y Camila, enfermera y apasionada por los animales.</p><p className="mt-5 text-lg leading-8 text-white/75">Juntos buscamos que cada perro viva una experiencia libre, natural y de socialización, con el tiempo y la atención que necesita.</p><div className="mt-9 grid gap-4 sm:grid-cols-2"><p className="flex gap-3"><ShieldCheck className="shrink-0 text-[#c8c879]" /> Supervisión y cuidado</p><p className="flex gap-3"><Bone className="shrink-0 text-[#c8c879]" /> Rutinas personalizadas</p><p className="flex gap-3"><Trees className="shrink-0 text-[#c8c879]" /> Naturaleza y espacio</p><p className="flex gap-3"><Heart className="shrink-0 text-[#c8c879]" /> Trato cercano y familiar</p></div></div>
        </div>
      </section>

      <section className="container py-24">
        <div className="grid gap-12 lg:grid-cols-[.85fr_1.15fr]">
          <div><span className="eyebrow">Antes de venir</span><h2 className="display mt-4 text-5xl font-bold">Condiciones para cuidar a todos</h2><p className="mt-5 text-lg leading-8 text-black/60">Para mantener una convivencia segura y positiva, cada nuevo primo debe cumplir algunas condiciones básicas.</p><a href={wa("Hola, quiero saber cómo es el proceso de adaptación y admisión.")} className="button mt-8 bg-[#303216] text-white">Consultar adaptación <ArrowRight size={18} /></a></div>
          <div className="rounded-[2.5rem] bg-[#ded1ae] p-8 md:p-10"><ul className="space-y-5">{[
            "Ser ampliamente sociable con otros perros y personas.",
            "Los machos mayores de un año deben estar castrados.",
            "Tener vacunas al día, incluida la vacuna contra la tos de las perreras.",
            "Contar con desparasitación interna y externa vigente.",
            "Traer el alimento con las cantidades indicadas.",
            "Identificar camitas, mantas o platos que acompañen al perro.",
          ].map((condition) => <li key={condition} className="flex gap-4 text-lg leading-7"><span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-[#77772f] text-white"><Check size={16} /></span>{condition}</li>)}</ul></div>
        </div>
      </section>

      <section className="bg-[#e9e1ca] py-24">
        <div className="container">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end"><div className="max-w-3xl"><span className="eyebrow">Un día con los primos</span><h2 className="display mt-4 text-5xl font-bold md:text-6xl">Mucho espacio para jugar, compartir y descansar</h2></div><a href={process.env.NEXT_PUBLIC_INSTAGRAM_URL || "#"} className="button border border-black/15 bg-white">Ver Instagram <ArrowRight size={18} /></a></div>
          <div className="mt-12 grid auto-rows-[220px] grid-cols-2 gap-4 md:grid-cols-3 md:auto-rows-[280px]">{gallery.map((photo) => <div key={photo.src} className={`relative overflow-hidden rounded-[1.7rem] ${photo.tall ? "row-span-2" : ""}`}><Image src={photo.src} alt={photo.alt} fill className="object-cover transition duration-500 hover:scale-105" sizes="(max-width: 768px) 50vw, 33vw" /></div>)}</div>
        </div>
      </section>

      <section id="tarifas" className="container py-24">
        <div className="text-center"><span className="eyebrow">Tarifas de referencia</span><h2 className="display mt-4 text-5xl font-bold">Elegí el cuidado que necesitan</h2><p className="mx-auto mt-5 max-w-2xl leading-7 text-black/60">Valores informados por el establecimiento. Consultá disponibilidad y confirmación del precio antes de coordinar.</p></div>
        <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">{[
          { name: "Hotel", price: "$950", unit: "por noche", detail: "Check-in entre 15:00 y 16:00. Check-out hasta el mediodía.", message: "Hola, quiero consultar disponibilidad para el hotel canino." },
          { name: "Guardería", price: "$800", unit: "por jornada", detail: "Jornada de día de campo con traslado incluido.", message: "Hola, quiero consultar por una jornada de guardería." },
          { name: "Plan mensual", price: "$5.900", unit: "desde", detail: "Dos veces por semana, con traslado incluido. También hay plan de tres veces.", message: "Hola, quiero consultar por los planes mensuales de guardería." },
        ].map((rate) => <article key={rate.name} className="rounded-[2rem] bg-white p-8 shadow-soft"><h3 className="text-xl font-black">{rate.name}</h3><strong className="display mt-5 block text-5xl text-[#77772f]">{rate.price}</strong><span className="mt-1 block text-sm font-bold uppercase tracking-wider text-black/45">{rate.unit}</span><p className="mt-6 min-h-24 leading-7 text-black/60">{rate.detail}</p><a href={wa(rate.message)} className="button mt-5 w-full bg-[#77772f] text-white">Consultar</a></article>)}</div>
        <div className="mx-auto mt-6 flex max-w-5xl flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white/60 p-5 text-sm text-black/60 sm:flex-row sm:items-center"><span className="flex items-center gap-2"><Clock3 size={18} /> No se reciben ni entregan perros después de las 19:00.</span><span>Traslados adicionales según zona: $200 por trayecto.</span></div>
      </section>

      <section className="container pb-24"><div className="rounded-[3rem] bg-[#ded1ae] p-10 md:p-16"><div className="flex flex-col justify-between gap-8 md:flex-row md:items-end"><div><span className="eyebrow">Tienda online</span><h2 className="display mt-3 text-5xl font-bold">Elegidos para ellos</h2><p className="mt-4 max-w-xl leading-7 text-black/60">Productos, accesorios y favoritos para acompañar su vida en casa.</p></div><Link href="/tienda" className="button bg-[#303216] text-white">Ver productos <ArrowRight size={18} /></Link></div></div></section>

      <section id="contacto" className="container pb-24"><div className="rounded-[3rem] bg-white p-10 text-center shadow-soft md:p-20"><h2 className="display text-5xl font-bold">¿Querés que sea parte de la familia?</h2><p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-black/60">Contanos sobre tu perro y las fechas que necesitás. Te respondemos por WhatsApp para coordinar disponibilidad y adaptación.</p><a href={wa("Hola, quiero contarles sobre mi perro y consultar disponibilidad.")} className="button mt-8 bg-[#77772f] text-white">Hablar por WhatsApp <ArrowRight size={18} /></a></div></section>
    </main>
  );
}
