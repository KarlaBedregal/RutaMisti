export const instant = false;

import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Stamp, Gift, Lock, QrCode, MapPin } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { NIVELES, siguienteNivel, progresoNivel } from "@/lib/pasaporte";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pasaporte" });
  return { title: t("titulo") };
}

export default async function PasaportePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pasaporte");
  const session = await auth();

  const encabezado = (
    <section
      className="px-4 pt-10 pb-8 text-center text-white"
      style={{ background: "linear-gradient(135deg, var(--primary-dark), var(--primary))" }}
    >
      <Stamp className="size-10 mx-auto mb-2 opacity-90" />
      <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ fontFamily: "var(--font-heading)" }}>
        {t("titulo")}
      </h1>
      <p className="text-white/85 max-w-md mx-auto">{t("subtitulo")}</p>
    </section>
  );

  const comoFunciona = (
    <div className="bg-white rounded-2xl p-6 shadow-sm">
      <h2 className="font-bold text-lg mb-4" style={{ color: "var(--primary-dark)" }}>{t("comoFunciona")}</h2>
      <ol className="grid gap-4 sm:grid-cols-3">
        {[QrCode, Stamp, Gift].map((Icon, i) => (
          <li key={i} className="flex sm:flex-col gap-3 sm:text-center sm:items-center">
            <span className="size-11 shrink-0 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: "var(--primary)" }}>
              <Icon className="size-5" />
            </span>
            <p className="text-sm text-gray-600">{t(`paso${i + 1}`)}</p>
          </li>
        ))}
      </ol>
    </div>
  );

  // Visitante sin cuenta (o negocio/admin): se explica el pasaporte
  if (!session?.user?.id || session.user.rol !== "turista") {
    return (
      <>
        <Header />
        <main className="flex-1" style={{ backgroundColor: "var(--bg-light)" }}>
          {encabezado}
          <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
            {comoFunciona}
            <NivelesLista t={t} desbloqueados={[]} />
            {!session?.user?.id && (
              <Link
                href={`/${locale}/ingresar?volver=${encodeURIComponent(`/${locale}/pasaporte`)}`}
                className="block text-center py-4 rounded-2xl font-semibold text-white"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {t("ingresaParaVer")}
              </Link>
            )}
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const userId = session.user.id;
  const [sellos, recompensas, negocios] = await Promise.all([
    prisma.sello.findMany({ where: { userId }, select: { negocioId: true, createdAt: true } }),
    prisma.recompensa.findMany({ where: { userId }, select: { nivel: true, codigo: true, usadaEn: true } }),
    prisma.negocio.findMany({
      where: { estado: "aprobado" },
      orderBy: [{ verificado: "desc" }, { ratingPromedio: "desc" }],
      select: {
        id: true, nombre: true, slug: true, distrito: true,
        fotos: { orderBy: { orden: "asc" }, take: 1, select: { url: true } },
      },
    }),
  ]);

  const selloPorNegocio = new Map<string, Date>(sellos.map((s) => [s.negocioId, s.createdAt] as [string, Date]));
  const total = sellos.length;
  const sig = siguienteNivel(total);
  const progreso = progresoNivel(total);
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-PE", { day: "numeric", month: "short", timeZone: "America/Lima" });

  // Sellados primero
  const ordenados = [...negocios].sort(
    (a, b) => Number(selloPorNegocio.has(b.id)) - Number(selloPorNegocio.has(a.id))
  );

  return (
    <>
      <Header />
      <main className="flex-1" style={{ backgroundColor: "var(--bg-light)" }}>
        {encabezado}
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
          {/* Resumen */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm text-gray-500">{t("tusSellos")}</p>
                <p className="text-4xl font-bold" style={{ color: "var(--primary)", fontFamily: "var(--font-heading)" }}>
                  {total}<span className="text-lg text-gray-400 font-semibold"> / {negocios.length}</span>
                </p>
              </div>
              <p className="text-sm text-gray-600 text-right max-w-[60%]">
                {sig
                  ? t("faltan", { n: sig.faltan, nivel: t(`niveles.${sig.id}.nombre`) })
                  : t("todosNiveles")}
              </p>
            </div>
            <div className="mt-4 h-3 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${Math.max(progreso, 4)}%`, backgroundColor: "var(--primary)" }} />
            </div>
          </div>

          {/* Recompensas */}
          <section>
            <h2 className="text-xl font-bold mb-3" style={{ color: "var(--primary-dark)", fontFamily: "var(--font-heading)" }}>
              {t("recompensas")}
            </h2>
            <NivelesLista t={t} desbloqueados={recompensas} />
          </section>

          {/* Sellos */}
          <section>
            <h2 className="text-xl font-bold mb-3" style={{ color: "var(--primary-dark)", fontFamily: "var(--font-heading)" }}>
              {t("misSellos")}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {ordenados.map((n) => {
                const fecha = selloPorNegocio.get(n.id);
                return (
                  <Link
                    key={n.id}
                    href={`/${locale}/negocio/${n.slug}`}
                    className={`relative rounded-2xl p-4 text-center border-2 transition-colors bg-white ${
                      fecha ? "border-[var(--primary)]" : "border-dashed border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div
                      className={`relative mx-auto size-20 rounded-full overflow-hidden border-4 ${fecha ? "" : "grayscale opacity-40"}`}
                      style={{ borderColor: fecha ? "var(--primary)" : "#e5e7eb" }}
                    >
                      <Image src={n.fotos[0]?.url ?? "/img/portada-arequipa.jpg"} alt="" fill sizes="80px" className="object-cover" />
                    </div>
                    {fecha && (
                      <span
                        className="absolute top-3 right-3 rotate-12 text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded border-2"
                        style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                      >
                        {fmt.format(fecha)}
                      </span>
                    )}
                    <p className={`mt-3 text-sm font-semibold leading-tight ${fecha ? "" : "text-gray-400"}`} style={fecha ? { color: "var(--text)" } : {}}>
                      {n.nombre}
                    </p>
                    {n.distrito && (
                      <p className="mt-1 text-xs text-gray-400 inline-flex items-center gap-1">
                        <MapPin className="size-3" />{n.distrito}
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>

          {comoFunciona}
        </div>
      </main>
      <Footer />
    </>
  );
}

function NivelesLista({
  t,
  desbloqueados,
}: {
  t: Awaited<ReturnType<typeof getTranslations>>;
  desbloqueados: { nivel: string; codigo: string; usadaEn: Date | null }[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {NIVELES.map((n) => {
        const r = desbloqueados.find((d) => d.nivel === n.id);
        return (
          <div
            key={n.id}
            className={`rounded-2xl p-5 ${r ? "text-white shadow-md" : "bg-white text-gray-500 shadow-sm"}`}
            style={r ? { background: "linear-gradient(135deg, var(--primary-dark), var(--primary))" } : {}}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide opacity-80">
                {t("nSellos", { n: n.sellos })}
              </span>
              {r ? <Gift className="size-5" /> : <Lock className="size-4" />}
            </div>
            <p className="mt-2 text-lg font-bold" style={r ? {} : { color: "var(--primary-dark)" }}>
              {t(`niveles.${n.id}.nombre`)}
            </p>
            <p className={`text-sm mt-1 ${r ? "text-white/85" : ""}`}>{t(`niveles.${n.id}.premio`)}</p>
            {r && (
              <p className="mt-3 inline-block font-mono text-sm font-bold bg-white/15 rounded-lg px-2.5 py-1">
                {r.usadaEn ? t("usada") : r.codigo}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
