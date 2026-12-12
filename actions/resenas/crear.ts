"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recalcularRating } from "@/lib/rating";

const schema = z.object({
  codigo: z.string().min(4).max(20),
  puntaje: z.coerce.number().int().min(1, "Elige de 1 a 5 estrellas").max(5),
  comentario: z.string().trim().max(800).optional(),
});

/**
 * Reseña verificada: solo se puede dejar desde la página de una reserva COMPLETADA
 * (el código de reserva es lo que prueba que el turista sí fue). Una reseña por reserva.
 */
export async function crearResena(data: unknown): Promise<{ success: true } | { error: string }> {
  const parsed = schema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const reserva = await prisma.reserva.findUnique({
    where: { codigo: parsed.data.codigo },
    select: { id: true, estado: true, negocioId: true, nombreContacto: true, resena: { select: { id: true } } },
  });
  if (!reserva) return { error: "Reserva no encontrada" };
  if (reserva.estado !== "completada") return { error: "Solo puedes opinar después de tu visita (reserva completada)" };
  if (reserva.resena) return { error: "Ya dejaste una reseña para esta reserva" };

  await prisma.resena.create({
    data: {
      reservaId: reserva.id,
      negocioId: reserva.negocioId,
      autorNombre: reserva.nombreContacto.split(" ")[0] ?? "Turista",
      puntaje: parsed.data.puntaje,
      comentario: parsed.data.comentario || null,
      estado: "visible",
    },
  });
  await recalcularRating(reserva.negocioId);
  return { success: true };
}
