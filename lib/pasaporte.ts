/**
 * Pasaporte digital RutaMisti: niveles y recompensas.
 * Los beneficios son configurables; cámbialos aquí cuando se acuerden con los negocios.
 */

export type NivelId = "explorador" | "arequipeno" | "leyenda";

export type Nivel = {
  id: NivelId;
  sellos: number;
  /** clave de traducción en messages/*.json → pasaporte.niveles.<id> */
};

export const NIVELES: Nivel[] = [
  { id: "explorador", sellos: 3 },
  { id: "arequipeno", sellos: 6 },
  { id: "leyenda", sellos: 10 },
];

/** Niveles que se alcanzan con esta cantidad de sellos. */
export function nivelesDesbloqueados(totalSellos: number): Nivel[] {
  return NIVELES.filter((n) => totalSellos >= n.sellos);
}

/** Próximo nivel por alcanzar (null si ya tiene todos). */
export function siguienteNivel(totalSellos: number): (Nivel & { faltan: number }) | null {
  const sig = NIVELES.find((n) => totalSellos < n.sellos);
  return sig ? { ...sig, faltan: sig.sellos - totalSellos } : null;
}

/** Progreso (0–100) hacia el próximo nivel, para la barra. */
export function progresoNivel(totalSellos: number): number {
  const sig = siguienteNivel(totalSellos);
  if (!sig) return 100;
  const previo = [...NIVELES].reverse().find((n) => totalSellos >= n.sellos)?.sellos ?? 0;
  return Math.round(((totalSellos - previo) / (sig.sellos - previo)) * 100);
}

/** Código de canje legible, p. ej. RM-EXP-7K3Q9. */
export function generarCodigo(nivel: NivelId, random: () => number = Math.random): string {
  const pref = { explorador: "EXP", arequipeno: "ARQ", leyenda: "LEY" }[nivel];
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O/1/I para que no se confundan
  let s = "";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(random() * chars.length)];
  return `RM-${pref}-${s}`;
}
