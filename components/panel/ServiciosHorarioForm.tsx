"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import OpcionChip from "@/components/ui/opcion-chip";
import { actualizarServiciosYHorario } from "@/actions/negocios/servicios-horario";

type Servicio = { id?: string; nombre: string; precio: string; duracionMin: string };

const DIAS = [
  ["lunes", "Lun"], ["martes", "Mar"], ["miercoles", "Mié"], ["jueves", "Jue"],
  ["viernes", "Vie"], ["sabado", "Sáb"], ["domingo", "Dom"],
] as const;

type HorarioDia = { abre: string; cierra: string; cerrado: boolean };

export default function ServiciosHorarioForm({
  negocioId,
  horario,
  servicios: iniciales,
}: {
  negocioId: string;
  horario: string | null;
  servicios: { id: string; nombreEs: string; precio: number; duracionMin: number | null }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Leer el horario guardado (JSON por día)
  let h: Record<string, HorarioDia> = {};
  try {
    h = horario ? JSON.parse(horario) : {};
  } catch {
    h = {};
  }
  const abiertos = DIAS.map(([d]) => d).filter((d) => h[d] && !h[d].cerrado);
  const primero = abiertos[0] ? h[abiertos[0]] : null;

  const [dias, setDias] = useState<string[]>(abiertos.length ? abiertos : ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]);
  const [abre, setAbre] = useState(primero?.abre ?? "09:00");
  const [cierra, setCierra] = useState(primero?.cierra ?? "18:00");
  const [servicios, setServicios] = useState<Servicio[]>(
    iniciales.length
      ? iniciales.map((s) => ({ id: s.id, nombre: s.nombreEs, precio: String(s.precio), duracionMin: s.duracionMin ? String(s.duracionMin) : "" }))
      : [{ nombre: "", precio: "", duracionMin: "" }]
  );

  const cambiar = (i: number, campo: keyof Servicio, v: string) =>
    setServicios((s) => s.map((x, k) => (k === i ? { ...x, [campo]: v } : x)));

  function guardar() {
    setMsg(null);
    startTransition(async () => {
      const r = await actualizarServiciosYHorario({
        negocioId,
        dias,
        abre,
        cierra,
        servicios: servicios
          .filter((s) => s.nombre.trim() || s.precio)
          .map((s) => ({
            id: s.id,
            nombre: s.nombre,
            precio: s.precio === "" ? -1 : Number(s.precio),
            duracionMin: s.duracionMin ? Number(s.duracionMin) : undefined,
          })),
      });
      if ("error" in r) setMsg({ ok: false, text: r.error });
      else {
        setMsg({ ok: true, text: "¡Horario y servicios guardados!" });
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
        <h2 className="font-semibold text-sm text-gray-700">Horario de atención</h2>
        <div className="flex flex-wrap gap-2">
          {DIAS.map(([v, l]) => (
            <OpcionChip key={v} tamano="pequeno" label={l} activo={dias.includes(v)} onClick={() => setDias((x) => (x.includes(v) ? x.filter((y) => y !== v) : [...x, v]))} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <div className="space-y-1.5">
            <Label htmlFor="abre">Abre</Label>
            <Input id="abre" type="time" value={abre} onChange={(e) => setAbre(e.target.value)} className="h-11" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cierra">Cierra</Label>
            <Input id="cierra" type="time" value={cierra} onChange={(e) => setCierra(e.target.value)} className="h-11" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
        <h2 className="font-semibold text-sm text-gray-700">Servicios, platos o experiencias</h2>
        <p className="text-xs text-gray-500 -mt-2">Si es un taller o tour, pon la duración: así aparece en el planificador de rutas.</p>
        {servicios.map((s, i) => (
          <div key={s.id ?? `n${i}`} className="grid grid-cols-12 gap-2 items-end rounded-xl p-3 bg-gray-50">
            <div className="col-span-12 sm:col-span-6 space-y-1">
              <Label className="text-xs">Nombre</Label>
              <Input value={s.nombre} onChange={(e) => cambiar(i, "nombre", e.target.value)} className="h-10 bg-white" />
            </div>
            <div className="col-span-5 sm:col-span-2 space-y-1">
              <Label className="text-xs">Precio S/</Label>
              <Input value={s.precio} onChange={(e) => cambiar(i, "precio", e.target.value)} type="number" min="0" step="0.5" className="h-10 bg-white" />
            </div>
            <div className="col-span-5 sm:col-span-3 space-y-1">
              <Label className="text-xs">Duración (min)</Label>
              <Input value={s.duracionMin} onChange={(e) => cambiar(i, "duracionMin", e.target.value)} type="number" min="0" step="15" placeholder="Talleres/tours" className="h-10 bg-white" />
            </div>
            <div className="col-span-2 sm:col-span-1 flex justify-end">
              <button
                type="button"
                disabled={servicios.length === 1}
                onClick={() => setServicios((x) => x.filter((_, k) => k !== i))}
                className="size-10 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-600 disabled:opacity-30"
                aria-label="Quitar servicio"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
        {servicios.length < 12 && (
          <button type="button" onClick={() => setServicios((x) => [...x, { nombre: "", precio: "", duracionMin: "" }])} className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--primary)" }}>
            <Plus className="size-4" /> Agregar otro
          </button>
        )}
      </div>

      {msg && <p className={`text-sm font-semibold ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
      <button type="button" onClick={guardar} disabled={isPending} className="w-full py-3.5 rounded-2xl font-semibold text-white disabled:opacity-50" style={{ backgroundColor: "var(--primary)" }}>
        {isPending ? "Guardando…" : "Guardar horario y servicios"}
      </button>
    </div>
  );
}
