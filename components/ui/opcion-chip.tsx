"use client";

import { CheckIcon } from "lucide-react";

type Props = {
  label: string;
  icon?: React.ReactNode;
  descripcion?: string;
  activo: boolean;
  onClick: () => void;
  /** "grande": tarjeta del planificador. "pequeno": chip de filtro en una fila. */
  tamano?: "grande" | "pequeno";
};

/** Viñeta para escoger rápido (reemplaza a los radio buttons y a los Select). */
export default function OpcionChip({ label, icon, descripcion, activo, onClick, tamano = "grande" }: Props) {
  if (tamano === "pequeno") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={activo}
        className={`shrink-0 inline-flex items-center gap-1.5 h-10 px-4 rounded-full border-2 text-sm font-semibold transition-colors whitespace-nowrap
          ${activo
            ? "border-[var(--primary)] bg-[var(--primary)] text-white"
            : "border-gray-200 bg-white text-[var(--text)] hover:border-[var(--primary)]"}`}
      >
        {icon}
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={`relative w-full flex items-center gap-3 rounded-2xl border-2 px-4 py-4 text-left transition-all
        ${activo
          ? "border-[var(--primary)] bg-[var(--primary)] text-white shadow-md"
          : "border-gray-200 bg-white text-[var(--text)] hover:border-[var(--primary)]"}`}
    >
      {icon && (
        <span
          className={`size-11 shrink-0 rounded-xl flex items-center justify-center
            ${activo ? "bg-white/20 text-white" : "bg-[var(--accent-soft)] text-[var(--primary)]"}`}
        >
          {icon}
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className="block text-base font-semibold leading-tight">{label}</span>
        {descripcion && (
          <span className={`block text-sm mt-0.5 ${activo ? "text-white/80" : "text-gray-500"}`}>{descripcion}</span>
        )}
      </span>
      {activo && (
        <span className="size-6 shrink-0 rounded-full bg-white text-[var(--primary)] flex items-center justify-center">
          <CheckIcon className="size-4" strokeWidth={3} />
        </span>
      )}
    </button>
  );
}
