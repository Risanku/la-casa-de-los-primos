"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export type PublicStoreSettings = {
  whatsappNumber: string;
  instagramUrl: string;
  contactEmail: string;
  pickupEnabled: boolean;
  pickupAddress: string;
  pickupNotes: string;
  deliveryConsultationEnabled: boolean;
  deliveryNotes: string;
  transferInstructionsEnabled: boolean;
};

export const DEFAULT_STORE_SETTINGS: PublicStoreSettings = {
  whatsappNumber: "59892188981",
  instagramUrl: "https://www.instagram.com/la_casadelos_primos/",
  contactEmail: "",
  pickupEnabled: true,
  pickupAddress: "Zona Ruta Perimetral 102 y Belloni, Montevideo.",
  pickupNotes: "",
  deliveryConsultationEnabled: true,
  deliveryNotes: "Costo y disponibilidad a consultar por WhatsApp.",
  transferInstructionsEnabled: false
};

type SettingsStatus = "loading" | "ready" | "error";
const Context = createContext<{settings: PublicStoreSettings; status: SettingsStatus}>({
  settings: DEFAULT_STORE_SETTINGS, status: "loading"
});
const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/$/, "");

export function StoreSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS);
  const [status, setStatus] = useState<SettingsStatus>("loading");
  const pathname = usePathname();

  useEffect(() => {
    let controller: AbortController | undefined;
    const refresh = async () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      setStatus("loading");
      try {
        const response = await fetch(apiUrl + "/settings", {
          cache: "no-store", signal: current.signal
        });
        if (!response.ok) throw new Error("Configuración no disponible");
        const data: PublicStoreSettings = await response.json();
        if (!current.signal.aborted) {
          setSettings(data);
          setStatus("ready");
        }
      } catch {
        if (!current.signal.aborted) setStatus("error");
      }
    };

    void refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("store-settings-updated", refresh);
    return () => {
      controller?.abort();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("store-settings-updated", refresh);
    };
  }, [pathname]);

  return <Context.Provider value={{settings, status}}>{children}</Context.Provider>;
}

export function useStoreSettings() {
  return useContext(Context);
}

export function whatsappLink(number: string, message: string) {
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
}

export function StoreContactLink({
  channel = "whatsapp", message = "", children, className
}: {
  channel?: "whatsapp" | "instagram";
  message?: string;
  children: ReactNode;
  className?: string;
}) {
  const { settings } = useStoreSettings();
  const href = channel === "instagram" ? settings.instagramUrl : whatsappLink(settings.whatsappNumber, message);
  return <a href={href} className={className}>{children}</a>;
}
