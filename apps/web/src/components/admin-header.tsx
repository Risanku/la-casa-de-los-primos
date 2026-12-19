"use client";

import Image from "next/image";

import {
  Package,
  ClipboardList,
  Settings
} from "lucide-react";

type Section = "products" | "orders" | "settings";

type Props = {
  section: Section;
  onSection: (section: Section) => void;
  profile: React.ReactNode;
};

export default function AdminHeader({
  section,
  onSection,
  profile
}: Props) {

  const navigation = [
    {
      id: "products" as const,
      label: "Productos",
      icon: Package
    },
    {
      id: "orders" as const,
      label: "Pedidos",
      icon: ClipboardList
    },
    {
      id: "settings" as const,
      label: "Configuración",
      icon: Settings
    }
  ];

  return (

    <header className="sticky top-0 z-50 border-b border-black/10 bg-[#f7f1df] shadow-sm">

      <div className="container flex min-h-20 flex-wrap items-center justify-between gap-3 py-3">

        <div className="flex items-center gap-3">

          <Image
            src="/images/logo.webp"
            alt="La Casa de los Primos"
            width={58}
            height={58}
            className="rounded-full"
            priority
          />

          <div className="hidden leading-tight sm:block">

            <strong className="block text-base">
              LA CASA DE LOS PRIMOS
            </strong>

            <span className="text-[10px] uppercase tracking-[.22em] text-black/55">
              Panel de administración
            </span>

          </div>

        </div>

        <nav
          aria-label="Navegación administrativa"
          className="order-last flex w-full flex-wrap items-center justify-center gap-2 lg:order-none lg:w-auto"
        >

          {navigation.map(item => {

            const Icon = item.icon;
            const active = section === item.id;

            return (

              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onSection(item.id)}
                className={
                  "flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-bold transition sm:px-5 sm:text-sm " +
                  (active
                    ? "bg-[#77772f] text-white"
                    : "text-[#303216] hover:bg-black/5")
                }
              >

                <Icon size={18}/>
                {item.label}

              </button>

            );

          })}

        </nav>

        <div className="shrink-0">
          {profile}
        </div>

      </div>

    </header>

  );
}
