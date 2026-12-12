/**
 * Asistente turístico de RutaMisti.
 * Entiende frases como "tengo 2 días, unos 150 soles y me encanta la comida"
 * y las convierte en las opciones del planificador (lib/planificador.ts).
 * Funciona con reglas (sin IA externa): no cuesta nada y responde al instante.
 * Más adelante se puede cambiar por un modelo de lenguaje sin tocar la interfaz.
 */

import type { Duracion, Presupuesto, Interes } from "@/lib/planificador";

export type Entendido = {
  duracion?: Duracion;
  presupuesto?: Presupuesto;
  intereses: Interes[];
};

/** Tipo de cambio aproximado para cuando escriben en dólares. */
const SOLES_POR_DOLAR = 3.7;

const NUMEROS: Record<string, number> = {
  un: 1, uno: 1, una: 1, one: 1, a: 1,
  dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5,
};

const PALABRAS_INTERES: Record<Exclude<Interes, "todo">, string[]> = {
  gastronomia: [
    "comida", "comer", "gastronom", "picanter", "rocoto", "chupe", "adobo", "restaurant", "cocina",
    "plato", "cafe", "café", "queso helado", "dulce", "chocolate", "food", "eat", "cooking", "pisco",
  ],
  cultura: [
    "cultura", "cultural", "artesan", "sillar", "tejid", "textil", "museo", "historia", " arte",
    "taller", "convento", "santa catalina", "iglesia", "ceramic", "cerámic", "culture", "craft", "museum", "history",
  ],
  naturaleza: [
    "naturaleza", "aventura", "paisaje", "colca", "misti", "volcán", "volcan", "trekking", "caminar",
    "caminata", "montaña", "cañón", "canon", "condor", "cóndor", "mirador", "nature", "adventure", "hike", "hiking", "landscape",
  ],
};

function normalizar(texto: string) {
  return ` ${texto.toLowerCase().replace(/\s+/g, " ")} `;
}

function leerDuracion(t: string): Duracion | undefined {
  if (/medio d[ií]a|media jornada|unas horas|pocas horas|half[- ]day|few hours|una tarde|una mañana|una manana/.test(t)) return "medio";
  if (/fin de semana|weekend/.test(t)) return "2";
  if (/todo el d[ií]a|full day|un solo d[ií]a/.test(t)) return "1";
  const m = t.match(/\s(\d+|un|uno|una|dos|tres|cuatro|cinco|one|two|three|four|five|a)\s+(d[ií]as?|days?|noches?|nights?)\b/);
  if (!m) return undefined;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMEROS[m[1]] ?? 1;
  if (n <= 1) return "1";
  if (n === 2) return "2";
  return "3";
}

function leerPresupuesto(t: string): Presupuesto | undefined {
  if (/sin l[ií]mite|no importa (el )?precio|lujo|luxury|no budget|money is no/.test(t)) return "mas";

  // "150 soles", "S/ 150", "s/.150", "150 lucas", "$40", "40 dólares", "40 usd"
  const soles = t.match(/s\/\.?\s*(\d{2,5})|(\d{2,5})\s*(soles|sol|lucas|pen)\b/);
  const dolares = t.match(/\$\s*(\d{1,5})|(\d{1,5})\s*(d[oó]lares|dollars|usd)\b/);
  let monto: number | undefined;
  if (soles) monto = Number(soles[1] ?? soles[2]);
  else if (dolares) monto = Number(dolares[1] ?? dolares[2]) * SOLES_POR_DOLAR;

  if (monto === undefined) {
    if (/barat|econ[oó]mic|poco dinero|poca plata|mochiler|cheap|budget|low cost/.test(t)) return "100";
    return undefined;
  }
  if (monto <= 100) return "100";
  if (monto <= 200) return "200";
  if (monto <= 400) return "400";
  return "mas";
}

function leerIntereses(t: string): Interes[] {
  if (/de todo|un poco de todo|todo un poco|everything|a bit of all/.test(t)) return ["todo"];
  const encontrados = (Object.keys(PALABRAS_INTERES) as (keyof typeof PALABRAS_INTERES)[]).filter((k) =>
    PALABRAS_INTERES[k].some((p) => t.includes(p))
  );
  return encontrados;
}

/** Lee lo que escribió el turista. Devuelve solo lo que pudo entender. */
export function entender(texto: string): Entendido {
  const t = normalizar(texto);
  return { duracion: leerDuracion(t), presupuesto: leerPresupuesto(t), intereses: leerIntereses(t) };
}

/** Junta lo entendido antes con lo nuevo (lo nuevo manda). */
export function combinar(previo: Entendido, nuevo: Entendido): Entendido {
  return {
    duracion: nuevo.duracion ?? previo.duracion,
    presupuesto: nuevo.presupuesto ?? previo.presupuesto,
    intereses: nuevo.intereses.length ? nuevo.intereses : previo.intereses,
  };
}

/** Qué falta preguntar, en orden. */
export function faltante(e: Entendido): "duracion" | "presupuesto" | "intereses" | null {
  if (!e.duracion) return "duracion";
  if (!e.presupuesto) return "presupuesto";
  if (e.intereses.length === 0) return "intereses";
  return null;
}
