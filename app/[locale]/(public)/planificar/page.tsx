import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PlanificadorWizard from "@/components/planificador/PlanificadorWizard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "planificar" });
  return { title: t("titulo"), description: t("subtitulo") };
}

export default async function PlanificarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("planificar");

  return (
    <>
      <Header />
      <main className="flex-1" style={{ backgroundColor: "var(--bg-light)" }}>
        <section
          className="px-4 pt-10 pb-8 text-center text-white"
          style={{ background: "linear-gradient(135deg, var(--primary-dark), var(--primary))" }}
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ fontFamily: "var(--font-heading)" }}>
            {t("titulo")}
          </h1>
          <p className="text-white/85 max-w-md mx-auto">{t("subtitulo")}</p>
        </section>
        <section className="px-4 py-10">
          <PlanificadorWizard locale={locale} />
          <p className="text-center text-sm text-gray-600 mt-8">
            {t("prefieresEscribir")}{" "}
            <Link href={`/${locale}/asistente`} className="font-semibold underline" style={{ color: "var(--primary)" }}>
              {t("hablaAsistente")}
            </Link>
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
