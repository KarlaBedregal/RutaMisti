"use server";

import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  reclamoId: z.string(),
  estado: z.enum(["pendiente", "en_proceso", "resuelto", "cerrado"]),
  respuesta: z.string().trim().max(2000).optional(),
});

/** El admin cambia el estado de un reclamo y guarda la respuesta. */
export async function responderReclamo(data: unknown): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (session?.user?.rol !== "admin") return { error: "Solo administradores" };

  const parsed = schema.safeParse(data);
  if (!parsed.success) return { error: "Datos inválidos" };
  const { reclamoId, estado, respuesta } = parsed.data;
  if ((estado === "resuelto" || estado === "cerrado") && !respuesta) {
    return { error: "Escribe la respuesta antes de marcarlo como resuelto o cerrado" };
  }

  await prisma.reclamo.update({
    where: { id: reclamoId },
    data: {
      estado,
      ...(respuesta ? { respuesta, fechaRespuesta: new Date() } : {}),
    },
  });
  return { success: true };
}
