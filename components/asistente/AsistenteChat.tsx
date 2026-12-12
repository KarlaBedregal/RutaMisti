"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { SendHorizontal, Sparkles, RotateCcw, MapPinned } from "lucide-react";
import OpcionChip from "@/components/ui/opcion-chip";
import { entender, combinar, faltante, type Entendido } from "@/lib/asistente";
import type { Interes } from "@/lib/planificador";

type Mensaje = { de: "asistente" | "turista"; texto: string };

const OPCIONES = {
  duracion: ["medio", "1", "2", "3"],
  presupuesto: ["100", "200", "400", "mas"],
  intereses: ["gastronomia", "cultura", "naturaleza", "todo"],
} as const;

export default function AsistenteChat({ locale }: { locale: string }) {
  const t = useTranslations("asistente");
  const tp = useTranslations("planificar");
  const router = useRouter();
  const [estado, setEstado] = useState<Entendido>({ intereses: [] });
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ de: "asistente", texto: t("saludo") }]);
  const [texto, setTexto] = useState("");
  const finRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensajes]);

  const pendiente = faltante(estado);
  const yaHablo = mensajes.some((m) => m.de === "turista");

  /** Resumen en palabras de lo que se entendió. */
  function resumen(e: Entendido) {
    const partes: string[] = [];
    if (e.duracion) partes.push(tp(`duracion.${e.duracion}`).toLowerCase());
    if (e.presupuesto) partes.push(tp(`presupuesto.${e.presupuesto}`));
    if (e.intereses.length) partes.push(e.intereses.map((i) => tp(`interes.${i}`).toLowerCase()).join(", "));
    return partes.join(" · ");
  }

  function responder(nuevo: Entendido, textoTurista: string) {
    const combinado = combinar(estado, nuevo);
    const entendioAlgo = Boolean(nuevo.duracion || nuevo.presupuesto || nuevo.intereses.length);
    const falta = faltante(combinado);
    const respuestas: Mensaje[] = [{ de: "turista", texto: textoTurista }];

    if (!entendioAlgo) {
      respuestas.push({ de: "asistente", texto: t("noEntendi") });
    } else {
      respuestas.push({ de: "asistente", texto: t("entendi", { resumen: resumen(combinado) }) });
    }
    if (falta) respuestas.push({ de: "asistente", texto: t(`pregunta.${falta}`) });
    else respuestas.push({ de: "asistente", texto: t("listo") });

    setEstado(combinado);
    setMensajes((m) => [...m, ...respuestas]);
  }

  function enviar(e?: React.FormEvent) {
    e?.preventDefault();
    const limpio = texto.trim();
    if (!limpio) return;
    setTexto("");
    responder(entender(limpio), limpio);
  }

  function elegirChip(campo: NonNullable<typeof pendiente>, valor: string) {
    const nuevo: Entendido =
      campo === "intereses"
        ? { intereses: [valor as Interes] }
        : campo === "duracion"
          ? { duracion: valor as Entendido["duracion"], intereses: [] }
          : { presupuesto: valor as Entendido["presupuesto"], intereses: [] };
    const etiqueta =
      campo === "intereses" ? tp(`interes.${valor}`) : campo === "duracion" ? tp(`duracion.${valor}`) : tp(`presupuesto.${valor}`);
    responder(nuevo, etiqueta);
  }

  function verRuta() {
    if (!estado.duracion || !estado.presupuesto || !estado.intereses.length) return;
    const qs = new URLSearchParams({ d: estado.duracion, p: estado.presupuesto, i: estado.intereses.join(",") });
    router.push(`/${locale}/planificar/resultado?${qs.toString()}`);
  }

  function reiniciar() {
    setEstado({ intereses: [] });
    setMensajes([{ de: "asistente", texto: t("saludo") }]);
  }

  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
      {/* Conversación */}
      <div className="flex-1 p-4 sm:p-6 space-y-3 min-h-[360px] max-h-[60vh] overflow-y-auto">
        {mensajes.map((m, i) => (
          <div key={i} className={`flex ${m.de === "turista" ? "justify-end" : "justify-start"} gap-2`}>
            {m.de === "asistente" && (
              <span className="size-8 shrink-0 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: "var(--primary)" }}>
                <Sparkles className="size-4" />
              </span>
            )}
            <p
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line ${
                m.de === "turista" ? "text-white rounded-br-md" : "rounded-bl-md"
              }`}
              style={
                m.de === "turista"
                  ? { backgroundColor: "var(--primary)" }
                  : { backgroundColor: "var(--accent-soft)", color: "var(--text)" }
              }
            >
              {m.texto}
            </p>
          </div>
        ))}

        {/* Respuestas rápidas */}
        {pendiente && (
          <div className="flex flex-wrap gap-2 pl-10">
            {OPCIONES[pendiente].map((v) => (
              <OpcionChip
                key={v}
                tamano="pequeno"
                label={
                  pendiente === "intereses" ? tp(`interes.${v}`) : pendiente === "duracion" ? tp(`duracion.${v}`) : tp(`presupuesto.${v}`)
                }
                activo={false}
                onClick={() => elegirChip(pendiente, v)}
              />
            ))}
          </div>
        )}

        {!pendiente && (
          <div className="pl-10 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={verRuta}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-semibold text-white shadow-md"
              style={{ backgroundColor: "var(--primary)" }}
            >
              <MapPinned className="size-5" /> {t("verRuta")}
            </button>
          </div>
        )}
        <div ref={finRef} />
      </div>

      {/* Ejemplos al inicio */}
      {!yaHablo && (
        <div className="px-4 sm:px-6 pb-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {[t("ejemplo1"), t("ejemplo2"), t("ejemplo3")].map((ej) => (
            <button
              key={ej}
              type="button"
              onClick={() => responder(entender(ej), ej)}
              className="shrink-0 text-sm px-3 py-2 rounded-xl border border-gray-200 text-gray-600 hover:border-[var(--primary)]"
            >
              “{ej}”
            </button>
          ))}
        </div>
      )}

      {/* Caja de texto */}
      <form onSubmit={enviar} className="border-t border-gray-100 p-3 flex gap-2 items-center">
        {yaHablo && (
          <button type="button" onClick={reiniciar} className="size-11 shrink-0 rounded-xl border border-gray-200 flex items-center justify-center" aria-label={t("reiniciar")}>
            <RotateCcw className="size-5 text-gray-500" />
          </button>
        )}
        <label htmlFor="asistente-input" className="sr-only">{t("placeholder")}</label>
        <input
          id="asistente-input"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={t("placeholder")}
          className="flex-1 min-w-0 h-11 px-4 rounded-xl bg-gray-50 text-base outline-none focus:ring-2 focus:ring-[var(--accent)]"
          autoComplete="off"
        />
        <button
          type="submit"
          className="size-11 shrink-0 rounded-xl flex items-center justify-center text-white disabled:opacity-40"
          style={{ backgroundColor: "var(--primary)" }}
          disabled={!texto.trim()}
          aria-label={t("enviar")}
        >
          <SendHorizontal className="size-5" />
        </button>
      </form>
    </div>
  );
}
