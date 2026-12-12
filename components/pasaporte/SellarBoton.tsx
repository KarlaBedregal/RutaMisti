"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import { Stamp, Gift, BookOpen } from "lucide-react";
import { sellarPasaporte, type ResultadoSello } from "@/actions/pasaporte/sellar";

export default function SellarBoton({
  slugCorto,
  locale,
  negocioSlug,
}: {
  slugCorto: string;
  locale: string;
  negocioSlug: string;
}) {
  const t = useTranslations("pasaporte");
  const { status } = useSession();
  const [pending, startTransition] = useTransition();
  const [res, setRes] = useState<ResultadoSello | null>(null);

  const volver = `/${locale}/q/${slugCorto}`;

  if (res?.ok) {
    return (
      <div className="text-center">
        <div
          className="mx-auto size-28 rounded-full border-4 border-dashed flex items-center justify-center rotate-[-8deg] animate-in zoom-in-50 duration-500"
          style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
        >
          <Stamp className="size-14" />
        </div>
        <h2 className="mt-4 text-xl font-bold" style={{ color: "var(--primary-dark)", fontFamily: "var(--font-heading)" }}>
          {res.nuevo ? t("selloNuevo") : t("selloRepetido")}
        </h2>
        <p className="text-gray-600 mt-1">{t("llevas", { n: res.total })}</p>

        {res.recompensasNuevas.map((nivel) => (
          <div key={nivel} className="mt-4 rounded-2xl p-4 text-left flex gap-3" style={{ backgroundColor: "var(--accent-soft)" }}>
            <Gift className="size-6 shrink-0" style={{ color: "var(--primary)" }} />
            <div>
              <p className="font-bold" style={{ color: "var(--primary-dark)" }}>
                {t("desbloqueaste", { nivel: t(`niveles.${nivel}.nombre`) })}
              </p>
              <p className="text-sm text-gray-600">{t(`niveles.${nivel}.premio`)}</p>
            </div>
          </div>
        ))}

        <div className="mt-6 grid grid-cols-1 gap-3">
          <Link
            href={`/${locale}/pasaporte`}
            className="inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold text-white"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <BookOpen className="size-5" /> {t("verPasaporte")}
          </Link>
          <Link
            href={`/${locale}/negocio/${negocioSlug}`}
            className="py-3.5 rounded-2xl font-semibold border-2 text-center"
            style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
          >
            {t("verNegocio")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="text-center">
      <div
        className="mx-auto size-20 rounded-full flex items-center justify-center"
        style={{ backgroundColor: "var(--accent-soft)", color: "var(--primary)" }}
      >
        <Stamp className="size-10" />
      </div>
      <h2 className="mt-4 text-xl font-bold" style={{ color: "var(--primary-dark)", fontFamily: "var(--font-heading)" }}>
        {t("ganaSello")}
      </h2>
      <p className="text-gray-600 mt-1 text-sm">{t("ganaSelloDesc")}</p>

      {res && !res.ok && (
        <p className="mt-3 text-sm font-semibold text-red-600">{t(`errores.${res.error}`)}</p>
      )}

      {status === "unauthenticated" ? (
        <div className="mt-6 grid gap-3">
          <Link
            href={`/${locale}/ingresar?volver=${encodeURIComponent(volver)}`}
            className="py-3.5 rounded-2xl font-semibold text-white text-center"
            style={{ backgroundColor: "var(--primary)" }}
          >
            {t("ingresaParaSellar")}
          </Link>
          <Link
            href={`/${locale}/registro`}
            className="py-3.5 rounded-2xl font-semibold border-2 text-center"
            style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
          >
            {t("crearCuenta")}
          </Link>
        </div>
      ) : (
        <button
          type="button"
          disabled={pending || status === "loading"}
          onClick={() => startTransition(async () => setRes(await sellarPasaporte({ slugCorto })))}
          className="mt-6 w-full py-4 rounded-2xl text-base font-semibold text-white shadow-md disabled:opacity-50"
          style={{ backgroundColor: "var(--primary)" }}
        >
          {pending ? t("sellando") : t("sellar")}
        </button>
      )}
    </div>
  );
}
