export const instant = false;

import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RegistrarNegocioForm from "@/components/panel/RegistrarNegocioForm";

export const metadata: Metadata = { title: "Registra tu negocio · RutaMisti" };

/** Alta del negocio para un usuario que ya inició sesión y todavía no tiene negocio. */
export default async function RegistrarNegocioPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/${locale}/ingresar?volver=${encodeURIComponent(`/${locale}/panel/registrar-negocio`)}`);
  }
  if (session.user.rol === "admin") redirect(`/${locale}/admin`);

  const yaTiene = await prisma.negocio.findFirst({ where: { ownerId: session.user.id }, select: { id: true } });
  if (yaTiene) redirect(`/${locale}/panel/negocio`);

  const categorias = await prisma.categoria.findMany({
    orderBy: { nombreEs: "asc" },
    select: { slug: true, nombreEs: true, icono: true },
  });

  return (
    <>
      <Header />
      <main className="flex-1" style={{ backgroundColor: "var(--bg-light)" }}>
        <section
          className="px-4 pt-10 pb-8 text-center text-white"
          style={{ background: "linear-gradient(135deg, var(--primary-dark), var(--primary))" }}
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ fontFamily: "var(--font-heading)" }}>
            Registra tu negocio
          </h1>
          <p className="text-white/85 max-w-md mx-auto">
            Llena estos datos una sola vez. Toma unos 5 minutos.
          </p>
        </section>
        <div className="max-w-2xl mx-auto px-4 py-8">
          <RegistrarNegocioForm categorias={categorias} locale={locale} />
        </div>
      </main>
      <Footer />
    </>
  );
}
