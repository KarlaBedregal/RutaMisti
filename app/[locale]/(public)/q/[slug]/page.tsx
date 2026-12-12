export const instant = false;

import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SellarBoton from "@/components/pasaporte/SellarBoton";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pasaporte" });
  return { title: t("qrMeta"), robots: { index: false } };
}

/** Página a la que lleva el QR impreso en cada negocio. */
export default async function QrPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pasaporte");

  const qr = await prisma.qrCode.findUnique({
    where: { slugCorto: slug },
    include: {
      ruta: { select: { slug: true } },
      negocio: {
        select: {
          nombre: true, slug: true, distrito: true, estado: true,
          fotos: { orderBy: { orden: "asc" }, take: 1, select: { url: true } },
        },
      },
    },
  });
  if (!qr) notFound();

  // Contador de escaneos + evento para estadísticas del negocio
  await prisma.$transaction([
    prisma.qrCode.update({ where: { id: qr.id }, data: { escaneos: { increment: 1 } } }),
    prisma.evento.create({ data: { tipo: "escaneo_qr", negocioId: qr.negocioId, rutaId: qr.rutaId } }),
  ]);

  // QR de una ruta temática: se va directo a la ruta
  if (qr.tipo === "ruta" && qr.ruta) redirect(`/${locale}/rutas/${qr.ruta.slug}`);
  if (!qr.negocio || qr.negocio.estado !== "aprobado") notFound();

  const foto = qr.negocio.fotos[0]?.url ?? "/img/portada-arequipa.jpg";

  return (
    <>
      <Header />
      <main className="flex-1 px-4 py-10" style={{ backgroundColor: "var(--bg-light)" }}>
        <div className="max-w-md mx-auto bg-white rounded-3xl shadow-sm overflow-hidden">
          <div className="relative h-44">
            <Image src={foto} alt={qr.negocio.nombre} fill sizes="448px" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 text-white">
              <p className="text-xs font-semibold uppercase tracking-wide text-white/80">{t("estasEn")}</p>
              <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{qr.negocio.nombre}</h1>
              {qr.negocio.distrito && <p className="text-sm text-white/85">{qr.negocio.distrito}</p>}
            </div>
          </div>
          <div className="p-6">
            <SellarBoton slugCorto={slug} locale={locale} negocioSlug={qr.negocio.slug} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
