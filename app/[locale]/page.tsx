import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { setRequestLocale } from "next-intl/server";
import Link from "next/link";
import Image from "next/image";
import { SearchIcon, ChefHat, Hammer, Compass, UtensilsCrossed, ArrowRight, Clock, Sparkles, Stamp } from "lucide-react";
import RecomendacionesParaTi from "@/components/home/RecomendacionesParaTi";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

/** Experiencias destacadas de la portada (fotos en /public/img). */
const EXPERIENCIAS = [
  { key: "rocoto", img: "/img/exp-rocoto.jpg", href: "/explorar?categoria=taller-de-cocina" },
  { key: "sillar", img: "/img/exp-sillar.jpg", href: "/explorar?categoria=artesania" },
  { key: "tejido", img: "/img/exp-tejido.jpg", href: "/explorar?categoria=experiencia-cultural" },
  { key: "paisajes", img: "/img/exp-colca.jpg", href: "/explorar?categoria=guia-local" },
] as const;

const CATEGORIAS = [
  { key: "picanterias", slug: "picanteria", Icon: UtensilsCrossed },
  { key: "artesania", slug: "artesania", Icon: Hammer },
  { key: "talleres", slug: "taller-de-cocina", Icon: ChefHat },
  { key: "guias", slug: "guia-local", Icon: Compass },
] as const;

const BUSQUEDAS_RAPIDAS = ["Rocoto relleno", "Sillar", "Yanahuara", "Tejidos", "Colca"];

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");

  return (
    <>
      <Header />
      <main className="flex-1">
        {/* ───────── Hero con foto de Arequipa ───────── */}
        <section className="relative min-h-[560px] md:min-h-[620px] flex items-center text-white overflow-hidden">
          <Image
            src="/img/portada-arequipa.jpg"
            alt={t("heroImgAlt")}
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_35%]"
          />
          {/* Capa para que el texto se lea sobre la foto */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(30,10,18,0.35) 0%, rgba(30,10,18,0.45) 45%, rgba(94,10,32,0.88) 100%)",
            }}
          />

          <div className="relative z-10 w-full max-w-3xl mx-auto px-5 py-16 text-center">
            <h1
              className="text-4xl md:text-6xl font-bold mb-4 leading-[1.1] drop-shadow"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              {t("heroTitle")}
            </h1>
            <p className="text-lg md:text-xl text-white/90 mb-8 max-w-xl mx-auto">{t("heroSubtitle")}</p>

            {/* Buscador: manda a /explorar?busqueda=... */}
            <form action={`/${locale}/explorar`} method="get" className="max-w-xl mx-auto" role="search">
              <label htmlFor="busqueda" className="sr-only">{t("heroPlaceholder")}</label>
              <div className="flex items-center bg-white rounded-2xl shadow-lg pl-4 pr-1.5 py-1.5">
                <SearchIcon className="size-5 shrink-0" style={{ color: "var(--primary)" }} />
                <input
                  id="busqueda"
                  name="busqueda"
                  type="text"
                  placeholder={t("heroPlaceholder")}
                  className="flex-1 min-w-0 bg-transparent px-3 py-3 text-base text-gray-800 outline-none placeholder:text-gray-400"
                />
                <button
                  type="submit"
                  className="hidden sm:inline-flex h-11 items-center px-5 rounded-xl font-semibold text-white"
                  style={{ backgroundColor: "var(--primary)" }}
                >
                  {t("buscar")}
                </button>
              </div>
            </form>

            {/* Búsquedas rápidas en chips */}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {BUSQUEDAS_RAPIDAS.map((q) => (
                <Link
                  key={q}
                  href={`/${locale}/explorar?busqueda=${encodeURIComponent(q)}`}
                  className="px-4 py-2 rounded-full text-sm font-semibold bg-white/15 border border-white/40 backdrop-blur hover:bg-white/25 transition-colors"
                >
                  {q}
                </Link>
              ))}
            </div>

            {/* Botones principales */}
            <div className="mt-8 grid grid-cols-2 gap-3 max-w-md mx-auto">
              <Link
                href={`/${locale}/explorar`}
                className="text-center py-3.5 rounded-2xl font-semibold text-base text-white shadow-md transition-opacity hover:opacity-90"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {t("heroCta")}
              </Link>
              <Link
                href={`/${locale}/planificar`}
                className="text-center py-3.5 rounded-2xl font-semibold text-base bg-white shadow-md transition-opacity hover:opacity-90"
                style={{ color: "var(--primary)" }}
              >
                {t("crearRuta")}
              </Link>
            </div>
          </div>
        </section>

        {/* ───────── Experiencias destacadas ───────── */}
        <section className="py-14 px-4" style={{ backgroundColor: "var(--bg-light)" }}>
          <div className="max-w-6xl mx-auto">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2
                  className="text-2xl md:text-3xl font-bold"
                  style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}
                >
                  {t("experienciasTitle")}
                </h2>
                <p className="text-gray-600 mt-1">{t("experienciasSubtitle")}</p>
              </div>
              <Link
                href={`/${locale}/explorar`}
                className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold shrink-0"
                style={{ color: "var(--primary)" }}
              >
                {t("verTodas")} <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {EXPERIENCIAS.map((exp) => (
                <Link key={exp.key} href={`/${locale}${exp.href}`} className="group block">
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-sm bg-gray-200">
                    <Image
                      src={exp.img}
                      alt={t(`exp.${exp.key}.titulo`)}
                      fill
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h3
                    className="mt-3 font-bold text-base md:text-lg leading-snug"
                    style={{ color: "var(--text)" }}
                  >
                    {t(`exp.${exp.key}.titulo`)}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500">
                    <span>{t(`exp.${exp.key}.tipo`)}</span>
                    <span aria-hidden>·</span>
                    <Clock className="size-3.5" />
                    <span>{t(`exp.${exp.key}.duracion`)}</span>
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ───────── Para ti (solo turistas con historial) ───────── */}
        <Suspense fallback={null}>
          <RecomendacionesParaTi locale={locale} />
        </Suspense>

        {/* ───────── Asistente + Pasaporte ───────── */}
        <section className="px-4 pt-12">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { href: `/${locale}/asistente`, Icon: Sparkles, titulo: t("asistenteTitulo"), texto: t("asistenteTexto"), cta: t("asistenteCta") },
              { href: `/${locale}/pasaporte`, Icon: Stamp, titulo: t("pasaporteTitulo"), texto: t("pasaporteTexto"), cta: t("pasaporteCta") },
            ].map(({ href, Icon, titulo, texto, cta }) => (
              <Link
                key={href}
                href={href}
                className="group flex gap-4 rounded-3xl p-6 border-2 border-transparent hover:border-[var(--primary)] transition-colors"
                style={{ backgroundColor: "var(--accent-soft)" }}
              >
                <span className="size-14 shrink-0 rounded-2xl flex items-center justify-center text-white" style={{ backgroundColor: "var(--primary)" }}>
                  <Icon className="size-7" />
                </span>
                <span>
                  <span className="block text-lg font-bold" style={{ color: "var(--primary-dark)", fontFamily: "var(--font-heading)" }}>{titulo}</span>
                  <span className="block text-sm text-gray-600 mt-1">{texto}</span>
                  <span className="inline-flex items-center gap-1 mt-3 text-sm font-semibold" style={{ color: "var(--primary)" }}>
                    {cta} <ArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ───────── Categorías ───────── */}
        <section className="py-12 px-4">
          <div className="max-w-4xl mx-auto">
            <h2
              className="text-2xl font-bold text-center mb-6"
              style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}
            >
              {t("categoriasTitle")}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {CATEGORIAS.map(({ key, slug, Icon }) => (
                <Link
                  key={key}
                  href={`/${locale}/explorar?categoria=${slug}`}
                  className="flex flex-col items-center gap-2 rounded-2xl p-5 border-2 border-transparent transition-colors hover:border-[var(--primary)]"
                  style={{ backgroundColor: "var(--accent-soft)" }}
                >
                  <span
                    className="size-12 rounded-full flex items-center justify-center text-white"
                    style={{ backgroundColor: "var(--primary)" }}
                  >
                    <Icon className="size-6" />
                  </span>
                  <span className="text-base font-semibold" style={{ color: "var(--primary-dark)" }}>
                    {t(`cat.${key}`)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ───────── CTA Negocio ───────── */}
        <section className="px-4 pb-14">
          <div
            className="max-w-4xl mx-auto rounded-3xl px-6 py-10 text-center text-white"
            style={{ background: "linear-gradient(135deg, var(--primary-dark), var(--primary))" }}
          >
            <h2 className="text-2xl md:text-3xl font-bold mb-3" style={{ fontFamily: "var(--font-heading)" }}>
              {t("negocioCtaTitle")}
            </h2>
            <p className="text-white/85 mb-6">{t("negocioCtaSubtitle")}</p>
            <Link
              href={`/${locale}/registra-tu-negocio`}
              className="inline-block px-8 py-3.5 rounded-full font-semibold bg-white transition-opacity hover:opacity-90"
              style={{ color: "var(--primary)" }}
            >
              {t("negocioCtaBtn")}
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
