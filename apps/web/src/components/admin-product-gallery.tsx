"use client";

import { useRef, useState } from "react";
import { ImagePlus, Star, Trash2, X } from "lucide-react";

export type PhotoProduct = {
  id: string;
  name: string;
  imageUrl?: string | null;
  imageUrls?: string[];
};

type Props = {
  product: PhotoProduct;
  api: (path: string, options?: RequestInit) => Promise<any>;
  onClose: () => void;
  onChange: (product: PhotoProduct) => void;
};

const MAX = 8;
const MAX_SIZE = 5 * 1024 * 1024;
const formats = ["image/jpeg", "image/png", "image/webp"];

function photoUrls(product: PhotoProduct) {
  return [...new Set([product.imageUrl, ...(product.imageUrls || [])]
    .filter((url): url is string => !!url))];
}

export default function AdminProductGallery({product, api, onClose, onChange}: Props) {
  const photos = photoUrls(product);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const path = "/products/admin/" + encodeURIComponent(product.id);

  function selectFiles(selected: File[]) {
    setError("");
    setNotice("");
    if (selected.length > MAX - photos.length) {
      setError("Podés seleccionar hasta " + (MAX - photos.length) + " fotos más.");
      return;
    }
    if (selected.some(file => !formats.includes(file.type) || file.size > MAX_SIZE || !file.size)) {
      setError("Cada imagen debe ser JPEG, PNG o WebP y pesar hasta 5 MB.");
      return;
    }
    setFiles(selected);
  }

  function apply(next: PhotoProduct) {
    onChange({
      ...product,
      imageUrl: next.imageUrl || null,
      imageUrls: next.imageUrls || []
    });
  }

  async function upload() {
    if (busy || !files.length || files.length > MAX - photos.length) return;
    setBusy(true);
    setError("");
    setNotice("");
    let completed = 0;
    try {
      for (const file of files) {
        const body = new FormData();
        body.append("image", file);
        const next = await api(path + "/image", { method: "POST", body });
        apply(next);
        completed++;
      }
      setNotice(completed + " fotografía(s) guardada(s).");
    } catch (reason) {
      setError((completed ? completed + " foto(s) guardada(s). " : "") +
        (reason instanceof Error ? reason.message : "No se pudo completar la carga."));
    } finally {
      setFiles(files.slice(completed));
      if (inputRef.current) inputRef.current.value = "";
      setBusy(false);
    }
  }

  async function modify(action: "cover" | "remove", url: string) {
    if (busy) return;
    if (action === "remove" && !window.confirm("¿Quitar esta foto de la galería del producto?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const next = await api(path + "/images", {
        method: "PATCH",
        body: JSON.stringify({ action, url })
      });
      apply(next);
      setNotice(action === "cover" ? "Portada actualizada." : "Fotografía quitada de la galería.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo actualizar la galería.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="gallery-title"
      className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/50 p-4"
      onKeyDown={event => { if (event.key === "Escape" && !busy) onClose(); }}>
      <section className="my-3 max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#fffbed] p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="gallery-title" className="display text-3xl font-black">Fotografías</h2>
            <p className="mt-1 break-words text-sm text-black/65">{product.name}</p>
          </div>
          <button type="button" autoFocus disabled={busy} onClick={onClose}
            aria-label="Cerrar galería" className="rounded-full p-2 hover:bg-black/5 disabled:opacity-40">
            <X size={22}/>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold">{photos.length} de {MAX} fotos</span>
          <span className="text-xs text-black/55">La portada se muestra en la tienda y el carrito.</span>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

        {photos.length ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((url, index) => (
              <div key={url} className={"min-w-0 overflow-hidden rounded-2xl border bg-white " + (index === 0 ? "border-[#77772f]" : "border-black/10")}>
                <div className="relative aspect-square bg-white">
                  <img src={url} alt={product.name + " · foto " + (index + 1)} className="h-full w-full object-contain p-2"/>
                  {index === 0 && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#77772f] px-2 py-1 text-[11px] font-bold text-white"><Star size={12}/> Portada</span>}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 border-t border-black/10 p-2">
                  <button type="button" disabled={busy || index === 0} onClick={() => void modify("cover", url)}
                    className="inline-flex items-center gap-1 rounded-lg p-2 text-xs font-bold text-[#77772f] disabled:opacity-40">
                    <Star size={14}/> {index === 0 ? "Principal" : "Portada"}
                  </button>
                  <button type="button" disabled={busy} onClick={() => void modify("remove", url)}
                    aria-label={"Quitar fotografía " + (index + 1)} className="rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:opacity-40">
                    <Trash2 size={16}/>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-[#77772f]/40 bg-white p-8 text-center text-black/55">
            <ImagePlus size={36} className="mx-auto mb-2 text-[#77772f]"/>
            Todavía no hay fotografías.
          </div>
        )}

        {photos.length < MAX && (
          <div className="mt-5 rounded-2xl border border-black/10 bg-white p-4">
            <label className="block text-sm font-bold">Agregar imágenes
              <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy}
                onChange={event => {
                  selectFiles(Array.from(event.target.files || []));
                  event.target.value = "";
                }}
                className="mt-3 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#f3efe3] file:px-3 file:py-2 file:font-bold"/>
            </label>
            <p className="mt-2 text-xs text-black/55">JPEG, PNG o WebP · hasta 5 MB por archivo.</p>
            {files.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-bold">{files.length} archivos seleccionados</p>
                <ul className="mt-1 space-y-1 text-xs text-black/65">
                  {files.map((file, index) => <li key={index} className="break-all">{file.name}</li>)}
                </ul>
                <button type="button" disabled={busy} onClick={() => setFiles([])} className="mt-2 text-xs font-bold text-black/60 underline disabled:opacity-40">Quitar selección</button>
              </div>
            )}
            <button type="button" disabled={busy || !files.length || files.length > MAX - photos.length}
              onClick={() => void upload()} className="button mt-4 w-full bg-[#77772f] text-white disabled:opacity-40">
              <ImagePlus size={18}/> {busy ? "Guardando..." : "Subir fotografías"}
            </button>
          </div>
        )}

        <button type="button" disabled={busy} onClick={onClose}
          className="button mt-5 w-full border border-black/15 bg-white disabled:opacity-40">Cerrar</button>
      </section>
    </div>
  );
}
