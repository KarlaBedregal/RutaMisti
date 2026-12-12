"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { recalcularRating } from "@/lib/rating";

const schema = z.object({
  negocioId: z.string(),
  estado: z.enum(["aprobado", "rechazado", "suspendido"]),
  motivoRechazo: z.string().max(300).optional(),
});

export async function aprobarNegocio(
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if ((session?.user as { rol?: string })?.rol !== "admin") {
    return { error: "Solo administradores" };
  }

  const parsed = schema.safeParse(data);
  if (!parsed.success) return { error: "Datos inválidos" };

  await prisma.negocio.update({
    where: { id: parsed.data.negocioId },
    data: { estado: parsed.data.estado },
  });

  return { success: true };
}

const verificarSchema = z.object({
  negocioId: z.string(),
  verificado: z.boolean(),
});

/** Marca o desmarca un negocio como verificado (insignia ✓). Solo admin. */
export async function marcarVerificado(
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if ((session?.user as { rol?: string })?.rol !== "admin") {
    return { error: "Solo administradores" };
  }

  const parsed = verificarSchema.safeParse(data);
  if (!parsed.success) return { error: "Datos inválidos" };

  await prisma.negocio.update({
    where: { id: parsed.data.negocioId },
    data: { verificado: parsed.data.verificado },
  });

  return { success: true };
}

const moderarResenaSchema = z.object({
  resenaId: z.string(),
  estado: z.enum(["visible", "oculta"]),
});

export async function moderarResena(
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if ((session?.user as { rol?: string })?.rol !== "admin") {
    return { error: "Solo administradores" };
  }

  const parsed = moderarResenaSchema.safeParse(data);
  if (!parsed.success) return { error: "Datos inválidos" };

  const resena = await prisma.resena.update({
    where: { id: parsed.data.resenaId },
    data: { estado: parsed.data.estado },
    select: { negocioId: true },
  });
  await recalcularRating(resena.negocioId);

  return { success: true };
}
