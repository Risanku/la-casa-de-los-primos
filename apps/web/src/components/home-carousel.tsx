"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { useStoreSettings, whatsappLink } from "./store-settings";

const slides = [
  {
    image: "/images/birthday-large.webp",
    alt: "Celebración canina en La Casa de los Primos",
    badge: "Tienda online · Productos para ellos",
    title: "Todo lo que necesitan, en un solo lugar",
    text: "Alimentos, accesorios, juguetes y productos seleccionados para acompañarlos todos los días.",
    action: "Comprar en la tienda",
    href: "/tienda",
  },
  {
    image: "/images/hero-dogs.webp",
    alt: "Perros grandes compartiendo una jornada en La Casa de los Primos",
    badge: "Hotel canino · Montevideo",
    title: "Una estadía libre, segura y en familia",
    text: "Un entorno amplio y cuidado donde cada perro puede jugar, descansar y sentirse como en casa.",
    action: "Consultar disponibilidad",
    href: "whatsapp",
  },
  {
    image: "/images/small-pool.webp",
    alt: "Perros chicos disfrutando la piscina",
    badge: "Guardería · Espacios por tamaño",
    title: "Diversión y cuidado durante todo el día",
    text: "Patios y habitaciones organizados para perros chicos y grandes, respetando sus ritmos y necesidades.",
    action: "Conocer la guardería",
    href: "#servicios",
  },
];

export default function HomeCarousel() {
  const { settings } = useStoreSettings();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % slides.length),
      6500,
    );
    return () => window.clearInterval(timer);
  }, [paused]);

  const previous = () =>
    setActive((current) => (current - 1 + slides.length) % slides.length);
  const next = () => setActive((current) => (current + 1) % slides.length);

  return (
    <section
      className="public-hero relative isolate min-h-[690px] overflow-hidden bg-[#3f4a22] text-[#f6f1e5] md:min-h-[760px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      aria-roledescription="carrusel"
      aria-label="Tienda, hotel y guardería de La Casa de los Primos"
    >
      {slides.map((slide, index) => (
        <div
          key={slide.image}
          className={`absolute inset-0 transition-opacity duration-700 ${
            index === active ? "z-10 opacity-100" : "pointer-events-none opacity-0"
          }`}
          aria-hidden={index !== active}
        >
          <Image
            src={slide.image}
            alt={slide.alt}
            fill
            priority={index === 0}
            className="object-cover object-center"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#252c19]/95 via-[#3f4a22]/75 to-[#3f4a22]/15" />
          <div className="hero-content container relative flex min-h-[690px] items-center py-24 md:min-h-[760px]">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/20 px-4 py-2 text-sm font-bold backdrop-blur">
                <MapPin size={16} /> {slide.badge}
              </span>
              <h1 className="display mt-7 text-5xl font-bold leading-[.96] sm:text-6xl md:text-8xl">
                {slide.title}
              </h1>
              <p className="mt-7 max-w-2xl text-lg leading-8 text-white/85 md:text-xl">
                {slide.text}
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                {slide.href.startsWith("/") ? (
                  <Link href={slide.href} className="button bg-[#f6f1e5] text-[#3f4a22]">
                    {slide.action} <ArrowRight size={18} />
                  </Link>
                ) : (
                  <a href={slide.href === "whatsapp" ? whatsappLink(settings.whatsappNumber, "Hola, quiero consultar disponibilidad para el hotel canino.") : slide.href} className="button bg-[#f6f1e5] text-[#3f4a22]">
                    {slide.action} <ArrowRight size={18} />
                  </a>
                )}
                <Link
                  href={active === 0 ? "#productos-destacados" : "/tienda"}
                  className="button border border-white/35 bg-white/10 text-white backdrop-blur"
                >
                  {active === 0 ? "Ver destacados" : "Ir a la tienda"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="container pointer-events-none absolute inset-x-0 bottom-7 z-30 flex items-center justify-between">
        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            onClick={previous}
            className="grid size-11 place-items-center rounded-full border border-white/30 bg-black/25 text-white backdrop-blur transition hover:bg-white hover:text-[#3f4a22]"
            aria-label="Banner anterior"
          >
            <ArrowLeft size={19} />
          </button>
          <button
            type="button"
            onClick={next}
            className="grid size-11 place-items-center rounded-full border border-white/30 bg-black/25 text-white backdrop-blur transition hover:bg-white hover:text-[#3f4a22]"
            aria-label="Banner siguiente"
          >
            <ArrowRight size={19} />
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-black/25 px-3 py-2 backdrop-blur">
          {slides.map((slide, index) => (
            <button
              type="button"
              key={slide.image}
              onClick={() => setActive(index)}
              className={`h-2.5 rounded-full transition-all ${
                index === active ? "w-8 bg-white" : "w-2.5 bg-white/45 hover:bg-white/70"
              }`}
              aria-label={`Mostrar banner ${index + 1}`}
              aria-current={index === active}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
