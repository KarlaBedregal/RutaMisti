"use server";

import { randomInt } from "crypto";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generarCodigo, nivelesDesbloqueados, type NivelId } from "@/lib/pasaporte";

const schema = z.object({ slugCorto: z.string().min(1).max(64) });

export type ResultadoSello =
  | { ok: true; nuevo: boolean; total: number; recompensasNuevas: NivelId[] }
  | { ok: false; error: "sin_sesion" | "qr_invalido" | "solo_turistas" };

/** Guarda el sello del negocio dueño del QR en el pasaporte del turista. */
export async function sellarPasaporte(data: unknown): Promise<ResultadoSello> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "sin_sesion" };
  if (session.user.rol !== "turista") return { ok: false, error: "solo_turistas" };

  const parsed = schema.safeParse(data);
  if (!parsed.success) return { ok: false, error: "qr_invalido" };

  const qr = await prisma.qrCode.findUnique({
    where: { slugCorto: parsed.data.slugCorto },
    select: { id: true, tipo: true, negocioId: true, negocio: { select: { estado: true } } },
  });
  if (!qr || qr.tipo !== "negocio" || !qr.negocioId || qr.negocio?.estado !== "aprobado") {
    return { ok: false, error: "qr_invalido" };
  }

  const userId = session.user.id;
  const existente = await prisma.sello.findUnique({
    where: { userId_negocioId: { userId, negocioId: qr.negocioId } },
    select: { id: true },
  });
  if (!existente) {
    await prisma.sello.create({ data: { userId, negocioId: qr.negocioId, qrCodeId: qr.id } });
  }

  const total = await prisma.sello.count({ where: { userId } });

  // Desbloquear recompensas que aún no tenga
  const yaTiene = new Set(
    (await prisma.recompensa.findMany({ where: { userId }, select: { nivel: true } })).map((r) => r.nivel)
  );
  const recompensasNuevas: NivelId[] = [];
  for (const nivel of nivelesDesbloqueados(total)) {
    if (yaTiene.has(nivel.id)) continue;
    for (let intento = 0; intento < 3; intento++) {
      try {
        await prisma.recompensa.create({
          data: { userId, nivel: nivel.id, codigo: generarCodigo(nivel.id, () => randomInt(0, 1_000_000) / 1_000_000) },
        });
        recompensasNuevas.push(nivel.id);
        break;
      } catch {
        // choque de código único: se reintenta con otro
      }
    }
  }

  return { ok: true, nuevo: !existente, total, recompensasNuevas };
}
