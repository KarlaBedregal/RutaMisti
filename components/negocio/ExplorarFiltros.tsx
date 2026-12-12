"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import OpcionChip from "@/components/ui/opcion-chip";
import { Search, X } from "lucide-react";

type Categoria = { slug: string; nombreEs: string; nombreEn: string; icono: string };

type Props = {
  categorias: Categoria[];
  locale: string;
};

const DISTRITOS = ["Yanahuara", "Cercado", "Cayma", "San Lázaro", "Sachaca"];
const PRESUPUESTOS = ["bajo", "medio", "alto"] as const;
const DURACIONES = ["corta", "media", "larga"] as const;

/** Fila de chips con scroll horizontal en celular. */
function FilaChips({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">{titulo}</p>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none]">{children}</div>
    </div>
  );
}

export default function ExplorarFiltros({ categorias, locale }: Props) {
  const t = useTranslations("explorar");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const actual = (key: string) => searchParams.get(key);

  /** Activa el valor; si ya estaba activo, lo quita (toggle). */
  const toggleParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (params.get(key) === value) params.delete(key);
      else params.set(key, value);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const handleBusqueda = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const params = new URLSearchParams(searchParams.toString());
      if (e.target.value) params.set("busqueda", e.target.value);
      else params.delete("busqueda");
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const limpiar = () => {
    const vista = searchParams.get("vista");
    router.push(vista ? `${pathname}?vista=${vista}` : pathname, { scroll: false });
  };

  const hayFiltros = ["busqueda", "categoria", "distrito", "precio", "presupuesto", "duracion", "yape"].some((k) =>
    searchParams.has(k)
  );

  return (
    <div className="flex flex-col gap-4 p-4 bg-white rounded-2xl shadow-sm border border-gray-100">
      {/* Búsqueda */}
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder={t("busquedaPlaceholder")}
          className="pl-10 h-12 text-base rounded-xl"
          defaultValue={searchParams.get("busqueda") ?? ""}
          onChange={handleBusqueda}
        />
      </div>

      <FilaChips titulo={t("filtroCategoria")}>
        {categorias.map((c) => (
          <OpcionChip
            key={c.slug}
            tamano="pequeno"
            label={`${c.icono} ${locale === "en" ? c.nombreEn : c.nombreEs}`}
            activo={actual("categoria") === c.slug}
            onClick={() => toggleParam("categoria", c.slug)}
          />
        ))}
      </FilaChips>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FilaChips titulo={t("filtroPresupuesto")}>
          {PRESUPUESTOS.map((p) => (
            <OpcionChip
              key={p}
              tamano="pequeno"
              label={t(`presupuesto.${p}`)}
              activo={actual("presupuesto") === p}
              onClick={() => toggleParam("presupuesto", p)}
            />
          ))}
        </FilaChips>

        <FilaChips titulo={t("filtroDuracion")}>
          {DURACIONES.map((d) => (
            <OpcionChip
              key={d}
              tamano="pequeno"
              label={t(`duracion.${d}`)}
              activo={actual("duracion") === d}
              onClick={() => toggleParam("duracion", d)}
            />
          ))}
        </FilaChips>
      </div>

      <FilaChips titulo={t("filtroDistrito")}>
        {DISTRITOS.map((d) => (
          <OpcionChip
            key={d}
            tamano="pequeno"
            label={d}
            activo={actual("distrito") === d}
            onClick={() => toggleParam("distrito", d)}
          />
        ))}
        <OpcionChip
          tamano="pequeno"
          label={`💜 ${t("aceptaYape")}`}
          activo={actual("yape") === "1"}
          onClick={() => toggleParam("yape", "1")}
        />
      </FilaChips>

      {hayFiltros && (
        <button
          type="button"
          onClick={limpiar}
          className="self-start inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-[var(--primary)]"
        >
          <X size={14} />
          {t("limpiarFiltros")}
        </button>
      )}
    </div>
  );
}
