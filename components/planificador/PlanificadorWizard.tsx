"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowLeft, Sunrise, Sun, CalendarDays, CalendarRange,
  Coins, Wallet, Banknote, Gem, UtensilsCrossed, Landmark, Mountain, Sparkles,
} from "lucide-react";
import OpcionChip from "@/components/ui/opcion-chip";
import type { Duracion, Presupuesto, Interes } from "@/lib/planificador";

const DURACIONES: { value: Duracion; Icon: typeof Sun }[] = [
  { value: "medio", Icon: Sunrise },
  { value: "1", Icon: Sun },
  { value: "2", Icon: CalendarDays },
  { value: "3", Icon: CalendarRange },
];
const PRESUPUESTOS: { value: Presupuesto; Icon: typeof Sun }[] = [
  { value: "100", Icon: Coins },
  { value: "200", Icon: Wallet },
  { value: "400", Icon: Banknote },
  { value: "mas", Icon: Gem },
];
const INTERESES: { value: Interes; Icon: typeof Sun }[] = [
  { value: "gastronomia", Icon: UtensilsCrossed },
  { value: "cultura", Icon: Landmark },
  { value: "naturaleza", Icon: Mountain },
  { value: "todo", Icon: Sparkles },
];

export default function PlanificadorWizard({ locale }: { locale: string }) {
  const t = useTranslations("planificar");
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [duracion, setDuracion] = useState<Duracion | null>(null);
  const [presupuesto, setPresupuesto] = useState<Presupuesto | null>(null);
  const [intereses, setIntereses] = useState<Interes[]>([]);

  const TOTAL = 3;
  const avanzar = () => setTimeout(() => setPaso((p) => Math.min(p + 1, TOTAL - 1)), 220);

  function toggleInteres(v: Interes) {
    if (v === "todo") return setIntereses((prev) => (prev.includes("todo") ? [] : ["todo"]));
    setIntereses((prev) => {
      const sinTodo = prev.filter((x) => x !== "todo");
      return sinTodo.includes(v) ? sinTodo.filter((x) => x !== v) : [...sinTodo, v];
    });
  }

  function verRuta() {
    if (!duracion || !presupuesto || intereses.length === 0) return;
    const qs = new URLSearchParams({ d: duracion, p: presupuesto, i: intereses.join(",") });
    router.push(`/${locale}/planificar/resultado?${qs.toString()}`);
  }

  const titulos = [t("pregDuracion"), t("pregPresupuesto"), t("pregIntereses")];

  return (
    <div className="w-full max-w-xl mx-auto">
      {/* Progreso */}
      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => setPaso((p) => Math.max(p - 1, 0))}
          disabled={paso === 0}
          className="size-11 shrink-0 rounded-xl border border-gray-200 bg-white flex items-center justify-center disabled:opacity-30"
          aria-label={t("atras")}
        >
          <ArrowLeft className="size-5" style={{ color: "var(--primary)" }} />
        </button>
        <div className="flex-1">
          <div className="flex justify-between text-xs font-semibold text-gray-500 mb-1.5">
            <span>{t("paso", { n: paso + 1, total: TOTAL })}</span>
          </div>
          <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${((paso + 1) / TOTAL) * 100}%`, backgroundColor: "var(--primary)" }}
            />
          </div>
        </div>
      </div>

      <h2
        className="text-2xl md:text-3xl font-bold mb-2"
        style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}
      >
        {titulos[paso]}
      </h2>
      {paso === 2 && <p className="text-gray-500 mb-5">{t("puedesVarias")}</p>}
      {paso !== 2 && <div className="mb-5" />}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {paso === 0 &&
          DURACIONES.map(({ value, Icon }) => (
            <OpcionChip
              key={value}
              label={t(`duracion.${value}`)}
              descripcion={t(`duracionDesc.${value}`)}
              icon={<Icon className="size-5" />}
              activo={duracion === value}
              onClick={() => { setDuracion(value); avanzar(); }}
            />
          ))}

        {paso === 1 &&
          PRESUPUESTOS.map(({ value, Icon }) => (
            <OpcionChip
              key={value}
              label={t(`presupuesto.${value}`)}
              descripcion={t(`presupuestoDesc.${value}`)}
              icon={<Icon className="size-5" />}
              activo={presupuesto === value}
              onClick={() => { setPresupuesto(value); avanzar(); }}
            />
          ))}

        {paso === 2 &&
          INTERESES.map(({ value, Icon }) => (
            <OpcionChip
              key={value}
              label={t(`interes.${value}`)}
              descripcion={t(`interesDesc.${value}`)}
              icon={<Icon className="size-5" />}
              activo={intereses.includes(value)}
              onClick={() => toggleInteres(value)}
            />
          ))}
      </div>

      {paso === 2 && (
        <button
          type="button"
          onClick={verRuta}
          disabled={intereses.length === 0}
          className="mt-6 w-full py-4 rounded-2xl text-base font-semibold text-white shadow-md disabled:opacity-40 transition-opacity"
          style={{ backgroundColor: "var(--primary)" }}
        >
          {t("verRuta")}
        </button>
      )}
    </div>
  );
}
