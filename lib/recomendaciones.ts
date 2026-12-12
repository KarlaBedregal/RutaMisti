/**
 * Recomendaciones personalizadas ("Para ti").
 * Se basa en lo que el turista ya hizo: categorías de sus reservas y de sus sellos.
 * Función pura para poder probarla.
 */

export type NegocioReco = {
  id: string;
  categoriaSlug: string;
  ratingPromedio: number;
  verificado: boolean;
};

/**
 * @param historial categorías de negocios que el turista reservó o selló (con repeticiones)
 * @param visitados ids de negocios que ya reservó o selló (no se vuelven a recomendar)
 */
export function recomendar<T extends NegocioReco>(
  negocios: T[],
  historial: string[],
  visitados: Set<string>,
  cantidad = 4
): T[] {
  if (historial.length === 0) return [];
  const peso = new Map<string, number>();
  for (const c of historial) peso.set(c, (peso.get(c) ?? 0) + 1);

  return negocios
    .filter((n) => !visitados.has(n.id))
    .map((n) => ({
      n,
      puntaje: (peso.get(n.categoriaSlug) ?? 0) * 2 + n.ratingPromedio + (n.verificado ? 0.5 : 0),
    }))
    .filter((x) => (peso.get(x.n.categoriaSlug) ?? 0) > 0 || x.n.ratingPromedio >= 4.5)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, cantidad)
    .map((x) => x.n);
}
