import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Store, CalendarCheck, Languages, BadgeCheck } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "registraNegocio" });
  return { title: t("titulo") };
}

const BENEFICIOS = [
  { key: "vitrina", Icon: Store },
  { key: "reservas", Icon: CalendarCheck },
  { key: "idiomas", Icon: Languages },
  { key: "verificado", Icon: BadgeCheck },
] as const;

export default async function RegistraNegocioPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("registraNegocio");

  return (
    <>
      <Header />
      <main className="flex-1" style={{ backgroundColor: "var(--bg-light)" }}>
        <section
          className="px-4 py-14 text-center text-white"
          style={{ background: "linear-gradient(135deg, var(--primary-dark), var(--primary))" }}
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-3" style={{ fontFamily: "var(--font-heading)" }}>
            {t("titulo")}
          </h1>
          <p className="text-white/85 max-w-xl mx-auto">{t("subtitulo")}</p>
        </section>

        <section className="max-w-4xl mx-auto px-4 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BENEFICIOS.map(({ key, Icon }) => (
              <div key={key} className="bg-white rounded-2xl p-5 shadow-sm flex gap-4">
                <span
                  className="size-11 shrink-0 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: "var(--primary)" }}
                >
                  <Icon className="size-5" />
                </span>
                <div>
                  <h2 className="font-bold text-base" style={{ color: "var(--primary-dark)" }}>
                    {t(`beneficios.${key}.titulo`)}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">{t(`beneficios.${key}.texto`)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="font-bold text-lg mb-3" style={{ color: "var(--primary-dark)" }}>
              {t("pasosTitulo")}
            </h2>
            <ol className="list-decimal pl-5 space-y-2 text-gray-700">
              <li>{t("paso1")}</li>
              <li>{t("paso2")}</li>
              <li>{t("paso3")}</li>
            </ol>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link
                href={`/${locale}/registro?volver=${encodeURIComponent(`/${locale}/panel/registrar-negocio`)}`}
                className="text-center px-8 py-3.5 rounded-2xl font-semibold text-white"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {t("cta")}
              </Link>
              <Link
                href={`/${locale}/panel/registrar-negocio`}
                className="text-center px-8 py-3.5 rounded-2xl font-semibold border-2"
                style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
              >
                {t("yaTengoCuenta")}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
