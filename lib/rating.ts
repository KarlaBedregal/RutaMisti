import { prisma } from "@/lib/prisma";

/** Recalcula ratingPromedio y totalResenas del negocio con sus reseñas visibles. */
export async function recalcularRating(negocioId: string) {
  const agg = await prisma.resena.aggregate({
    where: { negocioId, estado: "visible" },
    _avg: { puntaje: true },
    _count: { _all: true },
  });
  await prisma.negocio.update({
    where: { id: negocioId },
    data: {
      ratingPromedio: Math.round((agg._avg.puntaje ?? 0) * 10) / 10,
      totalResenas: agg._count._all,
    },
  });
}
