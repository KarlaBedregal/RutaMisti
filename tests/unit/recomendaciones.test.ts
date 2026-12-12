import { describe, it, expect } from "vitest";
import { recomendar } from "@/lib/recomendaciones";

const N = [
  { id: "a", categoriaSlug: "picanteria", ratingPromedio: 4.2, verificado: false },
  { id: "b", categoriaSlug: "picanteria", ratingPromedio: 4.8, verificado: true },
  { id: "c", categoriaSlug: "artesania", ratingPromedio: 4.0, verificado: false },
  { id: "d", categoriaSlug: "guia-local", ratingPromedio: 4.9, verificado: false },
];

describe("recomendar", () => {
  it("sin historial no recomienda nada", () => {
    expect(recomendar(N, [], new Set())).toEqual([]);
  });
  it("prioriza la categoría que más usó y no repite visitados", () => {
    const r = recomendar(N, ["picanteria", "picanteria", "artesania"], new Set(["a"]));
    expect(r[0].id).toBe("b");
    expect(r.map((x) => x.id)).not.toContain("a");
  });
  it("incluye negocios muy bien calificados de otras categorías", () => {
    const r = recomendar(N, ["artesania"], new Set());
    expect(r.map((x) => x.id)).toContain("d");
  });
});
