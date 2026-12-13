export const instant = false;

import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CambiarPasswordForm from "@/components/cuenta/CambiarPasswordForm";

export const metadata: Metadata = { title: "Mi cuenta · RutaMisti", robots: { index: false } };

const ESTADO: Record<string, { label: string; color: string }> = {
  pendiente: { label: "Pendiente", color: "#f59e0b" },
  confirmada: { label: "Confirmada", color: "#8f1030" },
  rechazada: { label: "Rechazada", color: "#ef4444" },
  cancelada: { label: "Cancelada", color: "#6b7280" },
  completada: { label: "Completada", color: "#10b981" },
  no_asistio: { label: "No asistió", color: "#9ca3af" },
};

export default async function CuentaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();
  if (!session?.user?.id) redirect(`/${locale}/ingresar?volver=${encodeURIComponent(`/${locale}/cuenta`)}`);
  const { id, rol } = session.user;

  const user = await prisma.user.findUnique({ where: { id }, select: { name: true, email: true, password: true } });
  const tienePassword = Boolean(user?.password);
  const reservas =
    rol === "turista"
      ? await prisma.reserva.findMany({
          where: { turistaId: id },
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            codigo: true, fecha: true, hora: true, estado: true,
            negocio: { select: { nombre: true } },
            resena: { select: { id: true } },
          },
        })
      : [];

  const accesos =
    rol === "admin"
      ? [{ href: `/${locale}/admin`, label: "Panel de administración" }]
      : rol === "negocio"
        ? [{ href: `/${locale}/panel/negocio`, label: "Panel de mi negocio" }]
        : [{ href: `/${locale}/pasaporte`, label: "Mi pasaporte" }, { href: `/${locale}/planificar`, label: "Planificar una ruta" }];

  return (
    <>
      <Header />
      <main className="flex-1 px-4 py-8" style={{ backgroundColor: "var(--bg-light)" }}>
        <div className="max-w-2xl mx-auto space-y-5">
          <div>
            <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}>
              Mi cuenta
            </h1>
            <p className="text-gray-600 text-sm mt-1">{user?.name} · {user?.email}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {accesos.map((a) => (
              <Link key={a.href} href={a.href} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: "var(--primary)" }}>
                {a.label}
              </Link>
            ))}
            {rol === "turista" && (
              <Link href={`/${locale}/registra-tu-negocio`} className="px-4 py-2.5 rounded-xl text-sm font-semibold border-2 bg-white" style={{ borderColor: "var(--primary)", color: "var(--primary)" }}>
                Registrar un negocio
              </Link>
            )}
          </div>

          {rol === "turista" && (
            <section className="bg-white rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold mb-3" style={{ color: "var(--primary-dark)" }}>Mis reservas</h2>
              {reservas.length === 0 ? (
                <p className="text-sm text-gray-500">Todavía no tienes reservas hechas con tu cuenta.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {reservas.map((r) => (
                    <li key={r.codigo}>
                      <Link href={`/${locale}/reserva/${r.codigo}`} className="flex items-center gap-3 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{r.negocio.nombre}</p>
                          <p className="text-xs text-gray-500">{r.fecha} · {r.hora} · <span className="font-mono">{r.codigo}</span></p>
                        </div>
                        {r.estado === "completada" && !r.resena && (
                          <span className="text-xs font-semibold" style={{ color: "var(--primary)" }}>Dejar reseña →</span>
                        )}
                        <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: ESTADO[r.estado]?.color ?? "#6b7280" }}>
                          {ESTADO[r.estado]?.label ?? r.estado}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Las cuentas creadas con Google no tienen contraseña propia */}
          {tienePassword && (
            <section className="bg-white rounded-2xl p-5 shadow-sm">
              <h2 className="font-semibold mb-3" style={{ color: "var(--primary-dark)" }}>Cambiar contraseña</h2>
              <CambiarPasswordForm />
            </section>
          )}

          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: `/${locale}` });
            }}
          >
            <button type="submit" className="w-full py-3 rounded-2xl font-semibold border-2 bg-white text-gray-600 border-gray-200">
              Cerrar sesión
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
