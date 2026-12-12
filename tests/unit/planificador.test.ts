import { describe, it, expect } from "vitest";
import { armarRuta, leerOpciones, type NegocioPlan } from "@/lib/planificador";

function negocio(id: string, categoriaSlug: string, servicios: NegocioPlan["servicios"], extra: Partial<NegocioPlan> = {}): NegocioPlan {
  return {
    id, nombre: id, slug: id, distrito: "Cercado", lat: -16.4, lng: -71.5,
    ratingPromedio: 4, verificado: false, categoriaSlug, foto: null, servicios, ...extra,
  };
}
const srv = (id: string, precio: number, duracionMin: number | null) =>
  ({ id, nombreEs: id, nombreEn: null, precio, duracionMin });

const NEGOCIOS: NegocioPlan[] = [
  negocio("picanteria", "picanteria", [srv("rocoto", 22, null), srv("chupe", 28, null)]),
  negocio("restaurante", "restaurante-tipico", [srv("menu", 30, null)]),
  negocio("cocina", "taller-de-cocina", [srv("clase-rocoto", 85, 180)]),
  negocio("sillar", "artesania", [srv("taller-sillar", 50, 90)]),
  negocio("tejido", "artesania", [srv("clase-tejido", 35, 120)], { ratingPromedio: 4.8 }),
  negocio("guia", "guia-local", [srv("city-tour", 60, 180), srv("colca", 280, 960)]),
];

describe("armarRuta", () => {
  it("medio día: una actividad y un almuerzo", () => {
    const plan = armarRuta({ duracion: "medio", presupuesto: "mas", intereses: ["cultura"] }, NEGOCIOS);
    expect(plan.paradas.map((p) => p.bloque)).toEqual(["manana", "mediodia"]);
    expect(plan.paradas[0].tipo).toBe("actividad");
    expect(plan.paradas[1].tipo).toBe("comida");
  });

  it("respeta el presupuesto por persona", () => {
    const plan = armarRuta({ duracion: "1", presupuesto: "100", intereses: ["todo"] }, NEGOCIOS);
    expect(plan.total).toBeLessThanOrEqual(100);
    expect(plan.paradas.length).toBeGreaterThan(0);
  });

  it("solo usa actividades de los intereses elegidos", () => {
    const plan = armarRuta({ duracion: "1", presupuesto: "mas", intereses: ["naturaleza"] }, NEGOCIOS);
    const actividades = plan.paradas.filter((p) => p.tipo === "actividad");
    expect(actividades.every((p) => p.negocio.categoriaSlug === "guia-local")).toBe(true);
  });

  it("no mete tours de más de medio día en un bloque", () => {
    const plan = armarRuta({ duracion: "3", presupuesto: "mas", intereses: ["naturaleza"] }, NEGOCIOS);
    expect(plan.paradas.some((p) => p.servicio.id === "colca")).toBe(false);
  });

  it("no repite negocios mientras haya otros disponibles", () => {
    const plan = armarRuta({ duracion: "1", presupuesto: "mas", intereses: ["todo"] }, NEGOCIOS);
    const ids = plan.paradas.map((p) => p.negocio.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("prioriza el mejor calificado", () => {
    const plan = armarRuta({ duracion: "medio", presupuesto: "mas", intereses: ["cultura"] }, NEGOCIOS);
    expect(plan.paradas[0].negocio.id).toBe("tejido");
  });
});

describe("leerOpciones", () => {
  it("lee parámetros válidos", () => {
    expect(leerOpciones({ d: "1", p: "200", i: "gastronomia,cultura" })).toEqual({
      duracion: "1", presupuesto: "200", intereses: ["gastronomia", "cultura"],
    });
  });
  it("rechaza parámetros inválidos", () => {
    expect(leerOpciones({ d: "9", p: "200" })).toBeNull();
    expect(leerOpciones({ d: "1" })).toBeNull();
  });
});
