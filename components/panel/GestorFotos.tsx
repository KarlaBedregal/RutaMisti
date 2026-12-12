"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { ImagePlus, Star, Trash2, Loader2 } from "lucide-react";
import { guardarFoto, marcarPortada, eliminarFoto } from "@/actions/negocios/fotos";

type Foto = { id: string; url: string; esPortada: boolean };

const MAX_FOTOS = 8;
const MAX_MB = 5;

/** Reduce la foto en el navegador (máx. 1600 px, JPEG) para que suba rápido desde el celular. */
async function comprimir(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export default function GestorFotos({ negocioId, negocioSlug, fotos }: { negocioId: string; negocioSlug: string; fotos: Foto[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(0);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const libres = MAX_FOTOS - fotos.length;

  async function elegir(e: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    const archivos = Array.from(e.target.files ?? []).slice(0, libres);
    e.target.value = "";
    if (archivos.length === 0) return;

    setSubiendo(archivos.length);
    for (const original of archivos) {
      try {
        const file = await comprimir(original);
        if (file.size > MAX_MB * 1024 * 1024) throw new Error(`"${original.name}" pesa más de ${MAX_MB} MB`);
        const limpio = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
        const blob = await upload(`negocios/${negocioSlug}/${limpio}`, file, {
          access: "public",
          handleUploadUrl: "/api/fotos/subir",
          clientPayload: negocioId,
        });
        const r = await guardarFoto({ negocioId, url: blob.url });
        if ("error" in r) throw new Error(r.error);
      } catch (err) {
        const msg = (err as Error).message ?? "";
        setError(
          msg.includes("SIN_ALMACENAMIENTO") || msg.includes("503")
            ? "La subida de fotos todavía no está activada en el servidor. Avísale al equipo de RutaMisti."
            : msg || "No se pudo subir la foto. Intenta de nuevo."
        );
      } finally {
        setSubiendo((n) => n - 1);
      }
    }
    router.refresh();
  }

  function accion(fn: () => Promise<{ success: true } | { error: string }>) {
    setError("");
    startTransition(async () => {
      const r = await fn();
      if ("error" in r) setError(r.error);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {fotos.map((f) => (
          <div key={f.id} className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 group">
            <Image src={f.url} alt="" fill sizes="(max-width: 640px) 50vw, 33vw" className="object-cover" />
            {f.esPortada && (
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full text-white" style={{ backgroundColor: "var(--primary)" }}>
                <Star className="size-3 fill-white" /> Portada
              </span>
            )}
            <div className="absolute bottom-0 inset-x-0 flex gap-1 p-2 bg-gradient-to-t from-black/60 to-transparent">
              {!f.esPortada && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => accion(() => marcarPortada({ fotoId: f.id }))}
                  className="flex-1 h-9 rounded-lg bg-white/90 text-xs font-semibold"
                  style={{ color: "var(--primary)" }}
                >
                  Usar de portada
                </button>
              )}
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  if (window.confirm("¿Borrar esta foto?")) accion(() => eliminarFoto({ fotoId: f.id }));
                }}
                className="h-9 w-9 shrink-0 ml-auto rounded-lg bg-white/90 flex items-center justify-center text-red-600"
                aria-label="Borrar foto"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}

        {Array.from({ length: subiendo }).map((_, i) => (
          <div key={`s${i}`} className="aspect-[4/3] rounded-2xl bg-gray-100 flex items-center justify-center">
            <Loader2 className="size-6 animate-spin" style={{ color: "var(--primary)" }} />
          </div>
        ))}

        {libres - subiendo > 0 && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={subiendo > 0}
            className="aspect-[4/3] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1 text-sm font-semibold transition-colors hover:bg-white disabled:opacity-50"
            style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
          >
            <ImagePlus className="size-7" />
            Agregar fotos
            <span className="text-xs font-normal text-gray-500">{libres} disponibles</span>
          </button>
        )}
      </div>

      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={elegir} />
      <p className="text-xs text-gray-500">
        JPG, PNG o WEBP, hasta {MAX_MB} MB cada una (se reducen solas al subir). Máximo {MAX_FOTOS} fotos. La portada es la que ven los turistas primero.
      </p>
    </div>
  );
}
