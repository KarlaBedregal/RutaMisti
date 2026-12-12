export const instant = false;

import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Clock, MapPin, BadgeCheck, Share2, RotateCcw } from "lucide-react";
import { prisma } from "@/lib/prisma";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MapaRutaDynamic from "@/components/ruta/MapaRutaDynamic";
import { armarRuta, leerOpciones, type NegocioPlan, type Bloque } from "@/lib/planificador";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "planificar" });
  return { title: t("resultadoMeta") };
}

/** Foto de respaldo por categoría cuando el negocio todavía no subió fotos. */
const FOTO_CATEGORIA: Record<string, string> = {
  picanteria: "/img/exp-rocoto.jpg",
  "restaurante-tipico": "/img/exp-rocoto.jpg",
  "taller-de-cocina": "/img/exp-rocoto.jpg",
  "cafe-dulceria": "/img/exp-rocoto.jpg",
  artesania: "/img/exp-sillar.jpg",
  "experiencia-cultural": "/img/exp-tejido.jpg",
  "guia-local": "/img/exp-colca.jpg",
};

const HORA: Record<Bloque, string> = { manana: "9:00", mediodia: "13:00", tarde: "15:30", noche: "19:30" };

function formatoDuracion(min: number | null) {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}

export default async function ResultadoPlanPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ d?: string; p?: string; i?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("planificar");
  const sp = await searchParams;

  const opciones = leerOpciones(sp);
  if (!opciones) redirect(`/${locale}/planificar`);

  const negociosDb = await prisma.negocio.findMany({
    where: { estado: "aprobado" },
    include: {
      categoria: { select: { slug: true } },
      fotos: { orderBy: { orden: "asc" }, take: 1, select: { url: true } },
      servicios: {
        where: { activo: true },
        select: { id: true, nombreEs: true, nombreEn: true, precio: true, duracionMin: true },
      },
    },
  });

  const negocios: NegocioPlan[] = negociosDb.map((n) => ({
    id: n.id,
    nombre: n.nombre,
    slug: n.slug,
    distrito: n.distrito,
    lat: n.lat,
    lng: n.lng,
    ratingPromedio: n.ratingPromedio,
    verificado: n.verificado,
    categoriaSlug: n.categoria.slug,
    foto: n.fotos[0]?.url ?? null,
    servicios: n.servicios,
  }));

  const plan = armarRuta(opciones, negocios);
  const diasLista = Array.from({ length: plan.dias }, (_, i) => i + 1);

  const titulo =
    opciones.duracion === "medio" ? t("tituloMedio") : t("tituloDias", { n: plan.dias });

  const query = new URLSearchParams({ d: opciones.duracion, p: opciones.presupuesto, i: opciones.intereses.join(",") });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const urlCompartir = `${siteUrl}/${locale}/planificar/resultado?${query.toString()}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${t("compartirTexto")} ${urlCompartir}`)}`;

  return (
    <>
      <Header />
      <main className="flex-1" style={{ backgroundColor: "var(--bg-light)" }}>
        {/* Encabezado */}
        <section
          className="px-4 pt-10 pb-8 text-white"
          style={{ background: "linear-gradient(135deg, var(--primary-dark), var(--primary))" }}
        >
          <div className="max-w-3xl mx-auto">
            <p className="text-sm font-semibold uppercase tracking-wide text-white/70 mb-1">{t("tuRuta")}</p>
            <h1 className="text-3xl md:text-4xl font-bold mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              {titulo}
            </h1>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1.5 rounded-full bg-white/15 text-sm font-semibold">
                {t(`duracion.${opciones.duracion}`)}
              </span>
              <span className="px-3 py-1.5 rounded-full bg-white/15 text-sm font-semibold">
                {t(`presupuesto.${opciones.presupuesto}`)}
              </span>
              {opciones.intereses.map((i) => (
                <span key={i} className="px-3 py-1.5 rounded-full bg-white/15 text-sm font-semibold">
                  {t(`interes.${i}`)}
                </span>
              ))}
            </div>
          </div>
        </section>

        <div className="max-w-3xl mx-auto px-4 py-8">
          {plan.paradas.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
              <p className="font-semibold text-gray-700">{t("sinResultados")}</p>
              <p className="text-sm text-gray-500 mt-1">{t("sinResultadosDesc")}</p>
              <Link
                href={`/${locale}/planificar`}
                className="mt-5 inline-block px-6 py-3 rounded-2xl font-semibold text-white"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {t("cambiarRespuestas")}
              </Link>
            </div>
          ) : (
            <>
              {/* Total */}
              <div className="bg-white rounded-2xl p-5 shadow-sm flex items-center justify-between gap-4 mb-8">
                <div>
                  <p className="text-sm text-gray-500">{t("totalEstimado")}</p>
                  <p className="text-3xl font-bold" style={{ color: "var(--primary)", fontFamily: "var(--font-heading)" }}>
                    S/ {plan.total.toFixed(0)}
                  </p>
                </div>
                <p className="text-sm text-gray-500 text-right">
                  {plan.tope !== null ? t("dentroPresupuesto", { tope: plan.tope }) : t("sinTope")}
                  <br />
                  {t("paradas", { n: plan.paradas.length })}
                </p>
              </div>

              {/* Itinerario por día */}
              {diasLista.map((dia) => {
                const delDia = plan.paradas.filter((p) => p.dia === dia);
                if (delDia.length === 0) return null;
                return (
                  <section key={dia} className="mb-10">
                    {plan.dias > 1 && (
                      <h2
                        className="text-xl font-bold mb-4"
                        style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}
                      >
                        {t("dia", { n: dia })}
                      </h2>
                    )}
                    <ol className="relative border-l-2 ml-3 space-y-6" style={{ borderColor: "var(--accent-soft)" }}>
                      {delDia.map((p) => {
                        const nombreServicio = locale === "en" && p.servicio.nombreEn ? p.servicio.nombreEn : p.servicio.nombreEs;
                        const foto = p.negocio.foto ?? FOTO_CATEGORIA[p.negocio.categoriaSlug] ?? "/img/portada-arequipa.jpg";
                        const dur = formatoDuracion(p.servicio.duracionMin);
                        const orden = plan.paradas.indexOf(p) + 1;
                        return (
                          <li key={`${p.dia}-${p.bloque}`} className="pl-6 relative">
                            <span
                              className="absolute -left-[15px] top-0 size-7 rounded-full text-white text-xs font-bold flex items-center justify-center border-2 border-white shadow"
                              style={{ backgroundColor: "var(--primary)" }}
                            >
                              {orden}
                            </span>
                            <p className="text-sm font-bold mb-2" style={{ color: "var(--primary)" }}>
                              {t(`bloque.${p.bloque}`)} · {HORA[p.bloque]}
                            </p>
                            <div className="bg-white rounded-2xl overflow-hidden shadow-sm flex flex-col sm:flex-row">
                              <div className="relative h-40 sm:h-auto sm:w-48 shrink-0 bg-gray-100">
                                <Image src={foto} alt={nombreServicio} fill sizes="(max-width: 640px) 100vw, 192px" className="object-cover" />
                              </div>
                              <div className="p-4 flex flex-col gap-1.5 flex-1">
                                <h3 className="font-bold text-lg leading-snug" style={{ color: "var(--text)" }}>
                                  {nombreServicio}
                                </h3>
                                <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
                                  {p.negocio.nombre}
                                  {p.negocio.verificado && (
                                    <BadgeCheck className="size-4" style={{ color: "var(--primary)" }} aria-label={t("verificado")} />
                                  )}
                                </p>
                                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
                                  {p.negocio.distrito && (
                                    <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{p.negocio.distrito}</span>
                                  )}
                                  {dur && <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{dur}</span>}
                                  <span className="font-semibold" style={{ color: "var(--primary)" }}>S/ {p.servicio.precio.toFixed(0)}</span>
                                </p>
                                <div className="flex gap-2 mt-2">
                                  <Link
                                    href={`/${locale}/reservar/${p.negocio.slug}?servicio=${p.servicio.id}`}
                                    className="flex-1 sm:flex-none text-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                                    style={{ backgroundColor: "var(--primary)" }}
                                  >
                                    {t("reservar")}
                                  </Link>
                                  <Link
                                    href={`/${locale}/negocio/${p.negocio.slug}`}
                                    className="flex-1 sm:flex-none text-center px-5 py-2.5 rounded-xl text-sm font-semibold border-2"
                                    style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                                  >
                                    {t("verNegocio")}
                                  </Link>
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                );
              })}

              {/* Mapa */}
              <h2
                className="text-xl font-bold mb-4"
                style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}
              >
                {t("enElMapa")}
              </h2>
              <MapaRutaDynamic
                paradas={plan.paradas.map((p, i) => ({
                  orden: i + 1,
                  nombre: p.negocio.nombre,
                  slug: `${p.negocio.slug}-${i}`,
                  lat: p.negocio.lat,
                  lng: p.negocio.lng,
                }))}
              />

              {/* Acciones */}
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold text-white"
                  style={{ backgroundColor: "var(--whatsapp)" }}
                >
                  <Share2 className="size-5" /> {t("compartir")}
                </a>
                <Link
                  href={`/${locale}/planificar`}
                  className="inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold border-2 bg-white"
                  style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                >
                  <RotateCcw className="size-5" /> {t("cambiarRespuestas")}
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
