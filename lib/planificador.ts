/**
 * Planificador de rutas de RutaMisti.
 * Función pura (sin base de datos) para poder probarla con Vitest.
 * Recibe las respuestas del turista y los negocios aprobados, y arma
 * un itinerario por días con bloques de mañana / mediodía / tarde / noche.
 */

export type Duracion = "medio" | "1" | "2" | "3";
export type Presupuesto = "100" | "200" | "400" | "mas";
export type Interes = "gastronomia" | "cultura" | "naturaleza" | "todo";
export type Bloque = "manana" | "mediodia" | "tarde" | "noche";

export type OpcionesPlan = {
  duracion: Duracion;
  presupuesto: Presupuesto;
  intereses: Interes[];
};

export type NegocioPlan = {
  id: string;
  nombre: string;
  slug: string;
  distrito: string | null;
  lat: number | null;
  lng: number | null;
  ratingPromedio: number;
  verificado: boolean;
  categoriaSlug: string;
  foto: string | null;
  servicios: { id: string; nombreEs: string; nombreEn: string | null; precio: number; duracionMin: number | null }[];
};

export type ParadaPlan = {
  dia: number;
  bloque: Bloque;
  tipo: "actividad" | "comida";
  negocio: Omit<NegocioPlan, "servicios">;
  servicio: NegocioPlan["servicios"][number];
};

export type Plan = {
  dias: number;
  paradas: ParadaPlan[];
  total: number;
  tope: number | null;
};

/** Categorías que cuentan para cada interés. */
export const CATEGORIAS_POR_INTERES: Record<Exclude<Interes, "todo">, string[]> = {
  gastronomia: ["picanteria", "restaurante-tipico", "taller-de-cocina", "cafe-dulceria"],
  cultura: ["artesania", "experiencia-cultural"],
  naturaleza: ["guia-local"],
};

/** Categorías donde se come (para el almuerzo y la cena). */
const CATEGORIAS_COMIDA = ["picanteria", "restaurante-tipico", "cafe-dulceria"];

/** Presupuesto máximo por persona para todo el viaje. */
export const TOPE_PRESUPUESTO: Record<Presupuesto, number | null> = {
  "100": 100,
  "200": 200,
  "400": 400,
  mas: null,
};

/** Bloques de cada día según cuánto tiempo se queda el turista. */
export function bloquesPorDia(duracion: Duracion): { dias: number; bloques: Bloque[] } {
  if (duracion === "medio") return { dias: 1, bloques: ["manana", "mediodia"] };
  return { dias: Number(duracion), bloques: ["manana", "mediodia", "tarde", "noche"] };
}

/** Máximo de minutos que puede durar una actividad en un bloque (medio día). */
const MAX_MIN_ACTIVIDAD = 300;

export function armarRuta(opciones: OpcionesPlan, negocios: NegocioPlan[]): Plan {
  const { dias, bloques } = bloquesPorDia(opciones.duracion);
  const tope = TOPE_PRESUPUESTO[opciones.presupuesto];

  const intereses = opciones.intereses.length === 0 || opciones.intereses.includes("todo")
    ? (["gastronomia", "cultura", "naturaleza"] as const)
    : opciones.intereses.filter((i): i is Exclude<Interes, "todo"> => i !== "todo");
  const categoriasActividad = new Set(intereses.flatMap((i) => CATEGORIAS_POR_INTERES[i]));

  // Mejor primero: verificados y con mejor rating
  const ordenados = [...negocios].sort(
    (a, b) => Number(b.verificado) - Number(a.verificado) || b.ratingPromedio - a.ratingPromedio
  );

  // Actividades = servicios con duración (talleres, tours, visitas)
  const actividades = ordenados.flatMap((n) =>
    categoriasActividad.has(n.categoriaSlug)
      ? n.servicios
          .filter((s) => s.duracionMin !== null && s.duracionMin <= MAX_MIN_ACTIVIDAD)
          .sort((a, b) => a.precio - b.precio)
          .map((s) => ({ negocio: n, servicio: s }))
      : []
  );

  // Comidas = platos de picanterías, restaurantes y cafés (el más económico de cada uno)
  const comidas = ordenados.flatMap((n) => {
    if (!CATEGORIAS_COMIDA.includes(n.categoriaSlug)) return [];
    const platos = n.servicios.filter((s) => s.duracionMin === null).sort((a, b) => a.precio - b.precio);
    return platos.length ? [{ negocio: n, servicio: platos[0] }] : [];
  });

  // Cuánto falta reservar para las comidas que vienen después (para no gastar todo en actividades)
  const comidaMinima = comidas.length ? Math.min(...comidas.map((c) => c.servicio.precio)) : 0;
  const slots: { dia: number; bloque: Bloque; tipo: ParadaPlan["tipo"] }[] = [];
  for (let d = 1; d <= dias; d++) {
    for (const b of bloques) {
      slots.push({ dia: d, bloque: b, tipo: b === "mediodia" || b === "noche" ? "comida" : "actividad" });
    }
  }

  const usados = new Set<string>();
  const paradas: ParadaPlan[] = [];
  let gastado = 0;

  slots.forEach((slot, idx) => {
    const comidasRestantes = slots.slice(idx + 1).filter((s) => s.tipo === "comida").length;
    const reservaComidas = comidasRestantes * comidaMinima;
    const disponible = tope === null ? Infinity : tope - gastado - reservaComidas;

    const lista = slot.tipo === "actividad" ? actividades : comidas;
    const elegido =
      lista.find((o) => !usados.has(o.negocio.id) && o.servicio.precio <= disponible) ??
      // si ya se usaron todos, se permite repetir negocio en otro día
      lista.find((o) => o.servicio.precio <= disponible && !paradas.some((p) => p.servicio.id === o.servicio.id));

    if (!elegido) return;
    usados.add(elegido.negocio.id);
    gastado += elegido.servicio.precio;
    const { servicios: _omit, ...negocio } = elegido.negocio;
    void _omit;
    paradas.push({ dia: slot.dia, bloque: slot.bloque, tipo: slot.tipo, negocio, servicio: elegido.servicio });
  });

  return { dias, paradas, total: gastado, tope };
}

/** Lee y valida los parámetros de la URL (?d=1&p=200&i=gastronomia,cultura). */
export function leerOpciones(sp: { d?: string; p?: string; i?: string }): OpcionesPlan | null {
  const duraciones: Duracion[] = ["medio", "1", "2", "3"];
  const presupuestos: Presupuesto[] = ["100", "200", "400", "mas"];
  const validos: Interes[] = ["gastronomia", "cultura", "naturaleza", "todo"];
  if (!sp.d || !duraciones.includes(sp.d as Duracion)) return null;
  if (!sp.p || !presupuestos.includes(sp.p as Presupuesto)) return null;
  const intereses = (sp.i ?? "todo").split(",").filter((x): x is Interes => validos.includes(x as Interes));
  return { duracion: sp.d as Duracion, presupuesto: sp.p as Presupuesto, intereses: intereses.length ? intereses : ["todo"] };
}
