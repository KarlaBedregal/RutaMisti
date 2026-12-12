"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { responderReclamo } from "@/actions/reclamos/responder";

type Reclamo = {
  id: string;
  codigo: string;
  tipo: string;
  nombre: string;
  email: string;
  telefono: string | null;
  detalle: string;
  pedido: string | null;
  estado: string;
  respuesta: string | null;
  createdAt: Date;
};

const ESTADO_COLOR: Record<string, string> = {
  pendiente: "#f59e0b",
  en_proceso: "#3b82f6",
  resuelto: "#10b981",
  cerrado: "#6b7280",
};

/** Responder y cambiar el estado de un reclamo. */
function ResponderReclamo({ r }: { r: Reclamo }) {
  const router = useRouter();
  const [respuesta, setRespuesta] = useState(r.respuesta ?? "");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function guardar(estado: string) {
    setError("");
    startTransition(async () => {
      const res = await responderReclamo({ reclamoId: r.id, estado, respuesta: respuesta || undefined });
      if ("error" in res) setError(res.error);
      else router.refresh();
    });
  }

  const asunto = encodeURIComponent(`Respuesta a tu ${r.tipo} ${r.codigo} - RutaMisti`);
  const cuerpo = encodeURIComponent(`Hola ${r.nombre},\n\n${respuesta}\n\nAtentamente,\nEquipo RutaMisti`);

  return (
    <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
      <label className="text-xs text-gray-400" htmlFor={`resp-${r.id}`}>Respuesta al consumidor</label>
      <textarea
        id={`resp-${r.id}`}
        value={respuesta}
        onChange={(e) => setRespuesta(e.target.value)}
        rows={3}
        className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)]"
        placeholder="Escribe la respuesta…"
      />
      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {r.estado === "pendiente" && (
          <button type="button" disabled={isPending} onClick={() => guardar("en_proceso")} className="text-xs px-3 py-2 rounded-lg font-medium text-white bg-blue-600">
            Marcar en proceso
          </button>
        )}
        <button type="button" disabled={isPending} onClick={() => guardar("resuelto")} className="text-xs px-3 py-2 rounded-lg font-medium text-white bg-green-600">
          Guardar y marcar resuelto
        </button>
        <button type="button" disabled={isPending} onClick={() => guardar("cerrado")} className="text-xs px-3 py-2 rounded-lg font-medium text-white bg-gray-600">
          Cerrar
        </button>
        {respuesta && (
          <a href={`mailto:${r.email}?subject=${asunto}&body=${cuerpo}`} className="text-xs px-3 py-2 rounded-lg font-medium border border-gray-300 text-gray-700">
            ✉️ Enviar por correo
          </a>
        )}
      </div>
    </div>
  );
}

export default function ReclamosAdmin({ reclamos }: { reclamos: Reclamo[] }) {
  if (reclamos.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center text-gray-400 text-sm">
        No hay reclamos registrados.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reclamos.map((r) => (
        <div key={r.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-3 border-b border-gray-50">
            <span className="font-mono text-sm font-semibold text-gray-700">{r.codigo}</span>
            <span
              className="text-xs px-2 py-0.5 rounded-full text-white capitalize"
              style={{ backgroundColor: ESTADO_COLOR[r.estado] ?? "#6b7280" }}
            >
              {r.estado}
            </span>
            <span className="text-xs text-gray-400 ml-auto capitalize">{r.tipo}</span>
          </div>
          <div className="px-5 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-gray-400">Reclamante</p>
                <p className="font-medium">{r.nombre}</p>
                <p className="text-xs text-gray-500">{r.email}</p>
                {r.telefono && <p className="text-xs text-gray-500">{r.telefono}</p>}
              </div>
              <div>
                <p className="text-xs text-gray-400">Fecha</p>
                <p className="text-sm">{new Date(r.createdAt).toLocaleDateString("es-PE")}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-400">Detalle</p>
              <p className="text-sm text-gray-700">{r.detalle}</p>
            </div>
            {r.pedido && (
              <div>
                <p className="text-xs text-gray-400">Pedido del consumidor</p>
                <p className="text-sm text-gray-700">{r.pedido}</p>
              </div>
            )}
            <ResponderReclamo r={r} />
          </div>
        </div>
      ))}
    </div>
  );
}
