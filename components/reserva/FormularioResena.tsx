"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { crearResena } from "@/actions/resenas/crear";

/** Aparece en la página de una reserva completada para dejar una reseña verificada. */
export default function FormularioResena({ codigo, negocioNombre, locale }: { codigo: string; negocioNombre: string; locale: string }) {
  const en = locale === "en";
  const router = useRouter();
  const [puntaje, setPuntaje] = useState(0);
  const [comentario, setComentario] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!puntaje) return setError(en ? "Choose from 1 to 5 stars" : "Elige de 1 a 5 estrellas");
    startTransition(async () => {
      const r = await crearResena({ codigo, puntaje, comentario });
      if ("error" in r) setError(r.error);
      else router.refresh();
    });
  }

  return (
    <form onSubmit={enviar} className="rounded-2xl p-5 space-y-4" style={{ backgroundColor: "var(--accent-soft)" }}>
      <div>
        <h2 className="font-bold" style={{ color: "var(--primary-dark)" }}>
          {en ? `How was your visit to ${negocioNombre}?` : `¿Qué tal tu visita a ${negocioNombre}?`}
        </h2>
        <p className="text-sm text-gray-600">
          {en ? "Your review will appear as verified." : "Tu reseña aparecerá como verificada."}
        </p>
      </div>
      <div className="flex gap-1" role="radiogroup" aria-label={en ? "Rating" : "Puntaje"}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={puntaje === n}
            aria-label={`${n}`}
            onClick={() => setPuntaje(n)}
            className="p-1"
          >
            <Star className="size-9" style={{ color: "#f4b400", fill: n <= puntaje ? "#f4b400" : "transparent" }} />
          </button>
        ))}
      </div>
      <textarea
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
        rows={3}
        maxLength={800}
        placeholder={en ? "Tell other travelers about your experience (optional)" : "Cuéntales a otros turistas cómo te fue (opcional)"}
        className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)]"
      />
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="w-full py-3.5 rounded-2xl font-semibold text-white disabled:opacity-50"
        style={{ backgroundColor: "var(--primary)" }}
      >
        {isPending ? (en ? "Sending…" : "Enviando…") : en ? "Post review" : "Publicar reseña"}
      </button>
    </form>
  );
}
