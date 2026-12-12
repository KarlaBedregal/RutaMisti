"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { MenuIcon, UserRound, LogOut } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import Logo from "@/components/layout/Logo";

export default function Header() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  const otherLocale = locale === "es" ? "en" : "es";
  const switchPath = pathname.replace(`/${locale}`, `/${otherLocale}`);

  const rol = (session?.user as { rol?: string })?.rol;
  const panelHref =
    rol === "admin" ? `/${locale}/admin` : rol === "negocio" ? `/${locale}/panel/negocio` : `/${locale}/pasaporte`;
  const panelLabel = rol === "admin" || rol === "negocio" ? t("miPanel") : t("miPasaporte");

  const links = [
    { href: `/${locale}/explorar`, label: t("explorar") },
    { href: `/${locale}/planificar`, label: t("planificar") },
    { href: `/${locale}/pasaporte`, label: t("pasaporte") },
    { href: `/${locale}/rutas`, label: t("rutas") },
  ];
  // En el menú del celular también va el asistente
  const linksMovil = [...links.slice(0, 2), { href: `/${locale}/asistente`, label: t("asistente") }, ...links.slice(2)];

  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <header className="bg-white/95 backdrop-blur border-b border-gray-100 sticky top-0 z-50 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link href={`/${locale}`} aria-label="RutaMisti — inicio">
          <Logo />
        </Link>

        {/* Nav escritorio */}
        <nav className="hidden md:flex items-center gap-6">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[15px] font-semibold transition-colors"
              style={{ color: isActive(l.href) ? "var(--primary)" : "#4b4550" }}
            >
              {l.label}
            </Link>
          ))}

          {session ? (
            <>
              <Link
                href={panelHref}
                className="text-sm font-semibold px-5 py-2.5 rounded-full text-white"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {panelLabel}
              </Link>
              <Link
                href={`/${locale}/cuenta`}
                className="size-10 rounded-full border border-gray-200 flex items-center justify-center hover:border-[var(--primary)]"
                aria-label={t("miCuenta")}
                title={t("miCuenta")}
              >
                <UserRound className="size-5" style={{ color: "var(--primary)" }} />
              </Link>
            </>
          ) : (
            <>
              <Link
                href={`/${locale}/registra-tu-negocio`}
                className="text-sm font-semibold px-5 py-2.5 rounded-full border-2"
                style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
              >
                {t("registraNegocio")}
              </Link>
              <Link
                href={`/${locale}/ingresar`}
                className="text-sm font-semibold px-5 py-2.5 rounded-full text-white"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {t("ingresar")}
              </Link>
            </>
          )}

          <button
            onClick={() => router.push(switchPath)}
            className="text-xs font-bold uppercase px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-[var(--primary)] transition-colors"
            aria-label={`Cambiar a ${otherLocale}`}
          >
            {otherLocale}
          </button>
        </nav>

        {/* Menú celular */}
        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={() => router.push(switchPath)}
            className="text-xs font-bold uppercase h-11 px-3 rounded-xl border border-gray-200 text-gray-500"
            aria-label={`Cambiar a ${otherLocale}`}
          >
            {otherLocale}
          </button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className="h-11 w-11 inline-flex items-center justify-center rounded-xl border border-gray-200"
              aria-label={t("menu")}
            >
              <MenuIcon className="size-5" style={{ color: "var(--primary)" }} />
            </SheetTrigger>
            <SheetContent side="right" className="p-6 pt-14 gap-2">
              <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
              <Logo className="mb-4" />
              {linksMovil.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="text-lg font-semibold py-3 border-b border-gray-100"
                  style={{ color: isActive(l.href) ? "var(--primary)" : "var(--text)" }}
                >
                  {l.label}
                </Link>
              ))}
              <div className="flex flex-col gap-3 mt-6">
                {session ? (
                  <>
                    <Link
                      href={panelHref}
                      onClick={() => setOpen(false)}
                      className="text-center text-base font-semibold py-3.5 rounded-2xl text-white"
                      style={{ backgroundColor: "var(--primary)" }}
                    >
                      {panelLabel}
                    </Link>
                    <Link
                      href={`/${locale}/cuenta`}
                      onClick={() => setOpen(false)}
                      className="text-center text-base font-semibold py-3.5 rounded-2xl border-2"
                      style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                    >
                      {t("miCuenta")}
                    </Link>
                    <button
                      type="button"
                      onClick={() => signOut({ redirectTo: `/${locale}` })}
                      className="inline-flex items-center justify-center gap-2 text-base font-semibold py-3 text-gray-500"
                    >
                      <LogOut className="size-4" /> {t("cerrarSesion")}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href={`/${locale}/ingresar`}
                      onClick={() => setOpen(false)}
                      className="text-center text-base font-semibold py-3.5 rounded-2xl text-white"
                      style={{ backgroundColor: "var(--primary)" }}
                    >
                      {t("ingresar")}
                    </Link>
                    <Link
                      href={`/${locale}/registra-tu-negocio`}
                      onClick={() => setOpen(false)}
                      className="text-center text-base font-semibold py-3.5 rounded-2xl border-2"
                      style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                    >
                      {t("registraNegocio")}
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
