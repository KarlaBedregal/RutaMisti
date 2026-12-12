import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recomendar } from "@/lib/recomendaciones";
import NegocioCard from "@/components/negocio/NegocioCard";

/**
 * Sección "Para ti" de la portada. Solo aparece si el turista inició sesión
 * y ya tiene reservas o sellos; si no, no muestra nada.
 */
export default async function RecomendacionesParaTi({ locale }: { locale: string }) {
  const session = await auth();
  if (!session?.user?.id || session.user.rol !== "turista") return null;
  const userId = session.user.id;

  const [reservas, sellos] = await Promise.all([
    prisma.reserva.findMany({
      where: { turistaId: userId },
      select: { negocioId: true, negocio: { select: { categoria: { select: { slug: true } } } } },
    }),
    prisma.sello.findMany({
      where: { userId },
      select: { negocioId: true, negocio: { select: { categoria: { select: { slug: true } } } } },
    }),
  ]);
  const historial = [...reservas, ...sellos].map((x) => x.negocio.categoria.slug);
  if (historial.length === 0) return null;
  const visitados = new Set([...reservas, ...sellos].map((x) => x.negocioId));

  const negocios = await prisma.negocio.findMany({
    where: { estado: "aprobado" },
    include: {
      categoria: { select: { nombreEs: true, nombreEn: true, icono: true, slug: true } },
      fotos: { select: { url: true, esPortada: true }, orderBy: { orden: "asc" } },
    },
  });

  const conSlug = negocios.map((n) => ({ ...n, categoriaSlug: n.categoria.slug }));
  const recos = recomendar<(typeof conSlug)[number]>(
    conSlug,
    historial,
    visitados,
    3
  );
  if (recos.length === 0) return null;

  const t = await getTranslations("home");
  const nombre = session.user.name?.split(" ")[0];

  return (
    <section className="py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold" style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}>
              {nombre ? t("paraTiNombre", { nombre }) : t("paraTi")}
            </h2>
            <p className="text-gray-600 mt-1">{t("paraTiSubtitulo")}</p>
          </div>
          <Link href={`/${locale}/pasaporte`} className="hidden sm:inline text-sm font-semibold shrink-0" style={{ color: "var(--primary)" }}>
            {t("verPasaporte")} →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {recos.map((n) => (
            <NegocioCard key={n.id} negocio={n} locale={locale} />
          ))}
        </div>
      </div>
    </section>
  );
}
