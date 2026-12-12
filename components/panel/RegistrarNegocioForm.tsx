"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Plus, Trash2, Store, MapPin, Clock, Wallet, UtensilsCrossed } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import OpcionChip from "@/components/ui/opcion-chip";
import { registrarNegocio } from "@/actions/negocios/registrar";

type Categoria = { slug: string; nombreEs: string; icono: string };
type Servicio = { nombre: string; precio: string; duracionMin: string };

const DISTRITOS = ["Cercado", "Yanahuara", "Cayma", "San Lázaro", "Sachaca", "Cerro Colorado", "J. L. Bustamante y Rivero", "Paucarpata"];
const DIAS = [
  ["lunes", "Lun"], ["martes", "Mar"], ["miercoles", "Mié"], ["jueves", "Jue"],
  ["viernes", "Vie"], ["sabado", "Sáb"], ["domingo", "Dom"],
] as const;
const PRECIOS = [
  { v: 1, label: "S/ Económico" },
  { v: 2, label: "S/S/ Moderado" },
  { v: 3, label: "S/S/S/ Premium" },
];

function Seccion({ icon, titulo, children }: { icon: React.ReactNode; titulo: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
      <h2 className="flex items-center gap-2 font-semibold" style={{ color: "var(--primary-dark)" }}>
        <span className="size-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--accent-soft)", color: "var(--primary)" }}>
          {icon}
        </span>
        {titulo}
      </h2>
      {children}
    </section>
  );
}

export default function RegistrarNegocioForm({ categorias, locale }: { categorias: Categoria[]; locale: string }) {
  const router = useRouter();
  const { update } = useSession();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const [categoria, setCategoria] = useState("");
  const [distrito, setDistrito] = useState("");
  const [otroDistrito, setOtroDistrito] = useState("");
  const [rangoPrecio, setRangoPrecio] = useState(1);
  const [aceptaYape, setAceptaYape] = useState(true);
  const [aceptaTarjeta, setAceptaTarjeta] = useState(false);
  const [idiomas, setIdiomas] = useState<("es" | "en")[]>(["es"]);
  const [dias, setDias] = useState<string[]>(["lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]);
  const [servicios, setServicios] = useState<Servicio[]>([{ nombre: "", precio: "", duracionMin: "" }]);

  const toggle = <T,>(lista: T[], v: T) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

  function cambiarServicio(i: number, campo: keyof Servicio, valor: string) {
    setServicios((s) => s.map((x, k) => (k === i ? { ...x, [campo]: valor } : x)));
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    const data = {
      nombre: String(fd.get("nombre") ?? ""),
      categoriaSlug: categoria,
      distrito: distrito === "__otro__" ? otroDistrito : distrito,
      direccion: String(fd.get("direccion") ?? ""),
      descripcionEs: String(fd.get("descripcionEs") ?? ""),
      descripcionEn: String(fd.get("descripcionEn") ?? "") || undefined,
      whatsapp: String(fd.get("whatsapp") ?? "").replace(/[\s-]/g, ""),
      rangoPrecio,
      aceptaYape,
      aceptaTarjeta,
      idiomas,
      dias,
      abre: String(fd.get("abre") ?? ""),
      cierra: String(fd.get("cierra") ?? ""),
      servicios: servicios
        .filter((s) => s.nombre.trim() || s.precio)
        .map((s) => ({
          nombre: s.nombre,
          precio: s.precio === "" ? -1 : Number(s.precio),
          duracionMin: s.duracionMin ? Number(s.duracionMin) : undefined,
        })),
    };

    startTransition(async () => {
      const r = await registrarNegocio(data);
      if ("error" in r) {
        if (r.error === "YA_TIENE_NEGOCIO") {
          router.push(`/${locale}/panel/negocio`);
          return;
        }
        setError(r.error);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      await update(); // refresca el rol en la sesión (turista → negocio)
      router.push(`/${locale}/panel/negocio?nuevo=1`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>
      )}

      <Seccion icon={<Store className="size-4" />} titulo="Tu negocio">
        <div className="space-y-1.5">
          <Label htmlFor="nombre">Nombre del negocio *</Label>
          <Input id="nombre" name="nombre" required placeholder="Ej. Picantería La Nueva Palomino" className="h-11" />
        </div>
        <div className="space-y-2">
          <Label>Categoría *</Label>
          <div className="flex flex-wrap gap-2">
            {categorias.map((c) => (
              <OpcionChip key={c.slug} tamano="pequeno" label={`${c.icono} ${c.nombreEs}`} activo={categoria === c.slug} onClick={() => setCategoria(c.slug)} />
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="descripcionEs">¿Qué ofreces? *</Label>
          <Textarea id="descripcionEs" name="descripcionEs" rows={4} required placeholder="Cuéntale al turista qué hace especial a tu negocio: tu historia, tus platos, tu taller…" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="descripcionEn">Descripción en inglés (opcional)</Label>
          <Textarea id="descripcionEn" name="descripcionEn" rows={3} placeholder="Si la dejas vacía, se mostrará la versión en español." />
        </div>
      </Seccion>

      <Seccion icon={<MapPin className="size-4" />} titulo="Ubicación y contacto">
        <div className="space-y-2">
          <Label>Distrito *</Label>
          <div className="flex flex-wrap gap-2">
            {DISTRITOS.map((d) => (
              <OpcionChip key={d} tamano="pequeno" label={d} activo={distrito === d} onClick={() => setDistrito(d)} />
            ))}
            <OpcionChip tamano="pequeno" label="Otro" activo={distrito === "__otro__"} onClick={() => setDistrito("__otro__")} />
          </div>
          {distrito === "__otro__" && (
            <Input value={otroDistrito} onChange={(e) => setOtroDistrito(e.target.value)} placeholder="Escribe tu distrito" className="h-11" />
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="direccion">Dirección *</Label>
          <Input id="direccion" name="direccion" required placeholder="Ej. Calle Jerusalén 205" className="h-11" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="whatsapp">WhatsApp *</Label>
          <Input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" required placeholder="951234567" className="h-11" />
          <p className="text-xs text-gray-500">Por aquí te escribirán los turistas y te llegarán los avisos de reservas.</p>
        </div>
      </Seccion>

      <Seccion icon={<Clock className="size-4" />} titulo="Horario e idiomas">
        <div className="space-y-2">
          <Label>Días de atención *</Label>
          <div className="flex flex-wrap gap-2">
            {DIAS.map(([v, l]) => (
              <OpcionChip key={v} tamano="pequeno" label={l} activo={dias.includes(v)} onClick={() => setDias((x) => toggle(x, v))} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="abre">Abre</Label>
            <Input id="abre" name="abre" type="time" defaultValue="09:00" required className="h-11" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cierra">Cierra</Label>
            <Input id="cierra" name="cierra" type="time" defaultValue="18:00" required className="h-11" />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Idiomas en los que atiendes</Label>
          <div className="flex flex-wrap gap-2">
            <OpcionChip tamano="pequeno" label="Español" activo={idiomas.includes("es")} onClick={() => setIdiomas((x) => (x.includes("es") && x.length === 1 ? x : toggle(x, "es")))} />
            <OpcionChip tamano="pequeno" label="Inglés" activo={idiomas.includes("en")} onClick={() => setIdiomas((x) => (x.includes("en") && x.length === 1 ? x : toggle(x, "en")))} />
          </div>
        </div>
      </Seccion>

      <Seccion icon={<Wallet className="size-4" />} titulo="Precios y pagos">
        <div className="flex flex-wrap gap-2">
          {PRECIOS.map((p) => (
            <OpcionChip key={p.v} tamano="pequeno" label={p.label} activo={rangoPrecio === p.v} onClick={() => setRangoPrecio(p.v)} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <OpcionChip tamano="pequeno" label="💜 Acepto Yape" activo={aceptaYape} onClick={() => setAceptaYape((v) => !v)} />
          <OpcionChip tamano="pequeno" label="💳 Acepto tarjeta" activo={aceptaTarjeta} onClick={() => setAceptaTarjeta((v) => !v)} />
        </div>
      </Seccion>

      <Seccion icon={<UtensilsCrossed className="size-4" />} titulo="Servicios, platos o experiencias">
        <p className="text-sm text-gray-500 -mt-2">
          Lo que el turista puede reservar o pedir. Si es un taller o tour, pon la duración: así aparece en el planificador de rutas.
        </p>
        <div className="space-y-3">
          {servicios.map((s, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-end rounded-xl p-3 bg-gray-50">
              <div className="col-span-12 sm:col-span-6 space-y-1">
                <Label className="text-xs">Nombre *</Label>
                <Input value={s.nombre} onChange={(e) => cambiarServicio(i, "nombre", e.target.value)} placeholder="Ej. Rocoto relleno / Clase de tejido" className="h-10 bg-white" />
              </div>
              <div className="col-span-5 sm:col-span-2 space-y-1">
                <Label className="text-xs">Precio S/ *</Label>
                <Input value={s.precio} onChange={(e) => cambiarServicio(i, "precio", e.target.value)} type="number" min="0" step="0.5" inputMode="decimal" className="h-10 bg-white" />
              </div>
              <div className="col-span-5 sm:col-span-3 space-y-1">
                <Label className="text-xs">Duración (min)</Label>
                <Input value={s.duracionMin} onChange={(e) => cambiarServicio(i, "duracionMin", e.target.value)} type="number" min="0" step="15" inputMode="numeric" placeholder="Solo talleres/tours" className="h-10 bg-white" />
              </div>
              <div className="col-span-2 sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setServicios((x) => (x.length === 1 ? x : x.filter((_, k) => k !== i)))}
                  disabled={servicios.length === 1}
                  className="size-10 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-600 disabled:opacity-30"
                  aria-label="Quitar servicio"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        {servicios.length < 8 && (
          <button
            type="button"
            onClick={() => setServicios((x) => [...x, { nombre: "", precio: "", duracionMin: "" }])}
            className="inline-flex items-center gap-1.5 text-sm font-semibold"
            style={{ color: "var(--primary)" }}
          >
            <Plus className="size-4" /> Agregar otro
          </button>
        )}
      </Seccion>

      <button
        type="submit"
        disabled={isPending}
        className="w-full py-4 rounded-2xl text-base font-semibold text-white shadow-md disabled:opacity-50"
        style={{ backgroundColor: "var(--primary)" }}
      >
        {isPending ? "Registrando…" : "Registrar mi negocio"}
      </button>
      <p className="text-center text-xs text-gray-500">
        El equipo de RutaMisti revisará tu negocio antes de publicarlo. Podrás editar estos datos desde tu panel.
      </p>
    </form>
  );
}
