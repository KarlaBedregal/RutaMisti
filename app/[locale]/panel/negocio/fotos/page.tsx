export const instant = false;

import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import GestorFotos from "@/components/panel/GestorFotos";

export const metadata: Metadata = { title: "Fotos · Panel RutaMisti" };

export default async function FotosPanelPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();
  if (!session?.user?.id) redirect(`/${locale}/ingresar`);

  const negocio = await prisma.negocio.findFirst({
    where: { ownerId: session.user.id },
    select: {
      id: true,
      slug: true,
      fotos: { orderBy: { orden: "asc" }, select: { id: true, url: true, esPortada: true } },
    },
  });
  if (!negocio) redirect(`/${locale}/panel/registrar-negocio`);

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}>
        Fotos de tu negocio
      </h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">
        Las fotos son lo primero que ve el turista. Sube fotos claras de tus platos, tu local o tu taller.
      </p>
      <GestorFotos negocioId={negocio.id} negocioSlug={negocio.slug} fotos={negocio.fotos} />
    </div>
  );
}
