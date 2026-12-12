import { describe, it, expect } from "vitest";
import { entender, combinar, faltante } from "@/lib/asistente";

describe("asistente: entender()", () => {
  it("entiende una frase completa en español", () => {
    expect(entender("Tengo 2 días, unos 150 soles y me encanta la comida")).toEqual({
      duracion: "2", presupuesto: "200", intereses: ["gastronomia"],
    });
  });

  it("entiende medio día y S/", () => {
    const e = entender("Solo medio día, S/ 80, quiero ver artesanía en sillar");
    expect(e.duracion).toBe("medio");
    expect(e.presupuesto).toBe("100");
    expect(e.intereses).toEqual(["cultura"]);
  });

  it("entiende inglés y dólares", () => {
    const e = entender("Three days in Arequipa, about $90, I love hiking and food");
    expect(e.duracion).toBe("3");
    expect(e.presupuesto).toBe("400"); // 90 USD ≈ S/ 333
    expect(e.intereses).toEqual(expect.arrayContaining(["gastronomia", "naturaleza"]));
  });

  it("fin de semana = 2 días; barato = menos de S/ 100", () => {
    const e = entender("un fin de semana barato");
    expect(e.duracion).toBe("2");
    expect(e.presupuesto).toBe("100");
  });

  it("'un poco de todo' marca todos los intereses", () => {
    expect(entender("quiero un poco de todo").intereses).toEqual(["todo"]);
  });

  it("no confunde 'parte' con arte", () => {
    expect(entender("la mayor parte del tiempo").intereses).toEqual([]);
  });
});

describe("asistente: combinar() y faltante()", () => {
  it("pregunta lo que falta en orden", () => {
    let e = entender("me gusta el Colca");
    expect(faltante(e)).toBe("duracion");
    e = combinar(e, entender("1 día"));
    expect(faltante(e)).toBe("presupuesto");
    e = combinar(e, entender("200 soles"));
    expect(faltante(e)).toBeNull();
    expect(e).toEqual({ duracion: "1", presupuesto: "200", intereses: ["naturaleza"] });
  });
});
