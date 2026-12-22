"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ShoppingBag, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CatalogCard, groupProducts, useCatalog } from "./catalog-card";

export default function FeaturedProductsCarousel() {
  const { products, loading, error } = useCatalog();
  const [active, setActive] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);

  const [motion, setMotion] = useState<{
    direction: 1 | -1;
    phase: "out" | "in";
  } | null>(null);
  const groups = useMemo(() => {
    const all = groupProducts(products).filter(g => g.variants.some(v => v.stock > 0));
    const featured = all.filter(g => g.featured);
    return featured.length ? featured : all;
  }, [products]);
  const visibleCount = Math.min(4, groups.length);
  const visible = Array.from({ length: visibleCount }, (_,i) => groups[(active + i) % groups.length]);
  useEffect(() => {
    if (
      groups.length <= 4 ||
      motion ||
      autoPaused ||
      hoverPaused ||
      focusPaused
    ) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;

      if (
        window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
      ) return;

      setMotion(current =>
        current ?? {
          direction: 1,
          phase: "out"
        }
      );

    }, 5000);

    return () => window.clearInterval(timer);

  }, [
    active,
    groups.length,
    motion,
    autoPaused,
    hoverPaused,
    focusPaused
  ]);

  function move(direction: 1 | -1) {
    if (motion || groups.length <= 4) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setActive(current =>
        (current + direction * 2 + groups.length) % groups.length
      );
      return;
    }

    setMotion({ direction, phase: "out" });
  }

  function finishMotion(event: React.AnimationEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || !motion) return;

    if (motion.phase === "out") {
      setActive(current =>
        (current + motion.direction * 2 + groups.length) % groups.length
      );

      setMotion({
        direction: motion.direction,
        phase: "in"
      });
    } else {
      setMotion(null);
    }
  }

  return <section id="productos-destacados" className="public-featured bg-[#e4e7d6] py-20">
    <div className="container">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div><span className="eyebrow">Productos destacados</span><h2 className="display mt-3 text-4xl font-bold md:text-6xl">Elegidos para consentirlos</h2></div>
        <div className="featured-controls flex items-center gap-2">
          <button type="button" disabled={groups.length <= 4} onClick={() => move(-1)} className="grid size-11 place-items-center rounded-full border border-black/15 bg-white disabled:opacity-40" aria-label="Productos anteriores"><ArrowLeft size={19}/></button>
          <button type="button" disabled={groups.length <= 4} onClick={() => move(1)} className="grid size-11 place-items-center rounded-full border border-black/15 bg-white disabled:opacity-40" aria-label="Productos siguientes"><ArrowRight size={19}/></button>
          <button
            type="button"
            disabled={groups.length <= 4}
            onClick={() => setAutoPaused(current => !current)}
            aria-label={autoPaused
              ? "Reanudar carrusel"
              : "Pausar carrusel"}
            title={autoPaused
              ? "Reanudar"
              : "Pausar"}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-black/15 bg-white transition hover:bg-[#f6f1e5] disabled:opacity-40"
          >
            {autoPaused
              ? <Play size={17}/>
              : <Pause size={17}/>}
          </button>

          <Link href="/tienda" className="button ml-2 bg-[#3f4a22] text-white">Ver tienda <ShoppingBag size={18}/></Link>
        </div>
      </div>
      {error ? <p className="mt-8 text-black/65">No se pudo cargar el catálogo.</p> :
        loading ? <div className="product-grid mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {[0,1,2,3].map(i => <div key={i} className="product-skeleton h-[390px] animate-pulse rounded-2xl bg-white/65"/>)}
        </div> : visible.length ? <div
          onAnimationEnd={finishMotion}

          onPointerEnter={event => {
            if (event.pointerType === "mouse") {
              setHoverPaused(true);
            }
          }}

          onPointerLeave={() => setHoverPaused(false)}

          onFocusCapture={() => setFocusPaused(true)}

          onBlurCapture={event => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget
              )
            ) {
              setFocusPaused(false);
            }
          }}
          data-motion={motion
            ? motion.phase + "-" + (motion.direction === 1 ? "next" : "prev")
            : undefined}
          className="featured-catalog-motion product-grid mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
        >
          {visible.map(group => <CatalogCard key={group.id} group={group} featured/>)}
        </div> : <p className="mt-8 text-black/60">Todavía no hay productos disponibles.</p>}
    </div>
  </section>;
}
