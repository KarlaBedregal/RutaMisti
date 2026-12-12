export const instant = false;

import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { randomBytes } from "crypto";

export const metadata: Metadata = { title: "Panel · RutaMisti" };

export default async function PanelDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();
  if (!session?.user?.id) redirect(`/${locale}/ingresar`);

  const negocio = await prisma.negocio.findFirst({
    where: { ownerId: session.user.id },
    select: {
      id: true,
      nombre: true,
      slug: true,
      estado: true,
      ratingPromedio: true,
      totalResenas: true,
      vistas: true,
      _count: {
        select: {
          reservas: true,
        },
      },
    },
  });

  if (!negocio) redirect(`/${locale}/panel/registrar-negocio`);

  const [reservasPendientes, reservasHoy] = await Promise.all([
    prisma.reserva.count({
      where: { negocioId: negocio.id, estado: "pendiente" },
    }),
    prisma.reserva.count({
      where: {
        negocioId: negocio.id,
        fecha: new Date().toISOString().slice(0, 10),
      },
    }),
  ]);

  const ultimasReservas = await prisma.reserva.findMany({
    where: { negocioId: negocio.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      codigo: true,
      nombreContacto: true,
      fecha: true,
      hora: true,
      personas: true,
      estado: true,
    },
  });

  // QR del pasaporte: cada negocio aprobado tiene uno (se crea la primera vez que entra al panel)
  let qrPasaporte: { slugCorto: string; escaneos: number } | null = null;
  let sellosEntregados = 0;
  if (negocio.estado === "aprobado") {
    qrPasaporte =
      (await prisma.qrCode.findFirst({
        where: { negocioId: negocio.id, tipo: "negocio", etiqueta: "Pasaporte" },
        select: { slugCorto: true, escaneos: true },
      })) ??
      (await prisma.qrCode.create({
        data: {
          tipo: "negocio",
          negocioId: negocio.id,
          etiqueta: "Pasaporte",
          slugCorto: `${negocio.slug.slice(0, 24)}-${randomBytes(3).toString("hex")}`,
        },
        select: { slugCorto: true, escaneos: true },
      }));
    sellosEntregados = await prisma.sello.count({ where: { negocioId: negocio.id } });
  }

  const ESTADO_COLOR: Record<string, string> = {
    pendiente: "#f59e0b",
    confirmada: "#8f1030",
    rechazada: "#ef4444",
    cancelada: "#6b7280",
    completada: "#10b981",
    no_asistio: "#9ca3af",
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1
          className="text-2xl font-bold"
          style={{ fontFamily: "var(--font-heading)", color: "var(--primary-dark)" }}
        >
          Hola, {session.user.name?.split(" ")[0] ?? ""}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Panel de {negocio.nombre}
          {negocio.estado !== "aprobado" && (
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700">
              {negocio.estado === "pendiente" ? "En revisión" : negocio.estado}
            </span>
          )}
        </p>
      </div>

      {negocio.estado === "pendiente" && (
        <div className="mb-6 rounded-2xl p-5 border-2" style={{ borderColor: "var(--primary)", backgroundColor: "var(--accent-soft)" }}>
          <p className="font-semibold" style={{ color: "var(--primary-dark)" }}>✅ ¡Tu negocio fue registrado! Ahora está en revisión.</p>
          <p className="text-sm text-gray-700 mt-1">
            El equipo de RutaMisti lo revisará y, cuando lo apruebe, aparecerá en Explorar, en el planificador y tendrás tu QR del pasaporte.
            Mientras tanto, <strong>sube fotos de tu negocio</strong> y revisa tus datos.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <Link href={`/${locale}/panel/negocio/fotos`} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: "var(--primary)" }}>
              Subir fotos
            </Link>
            <Link href={`/${locale}/panel/negocio/perfil`} className="px-4 py-2.5 rounded-xl text-sm font-semibold border-2 bg-white" style={{ borderColor: "var(--primary)", color: "var(--primary)" }}>
              Revisar mis datos
            </Link>
          </div>
        </div>
      )}

      {/* Métricas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Reservas pendientes", value: reservasPendientes, color: "#f59e0b" },
          { label: "Reservas hoy", value: reservasHoy, color: "var(--primary)" },
          { label: "Total reservas", value: negocio._count.reservas, color: "#6366f1" },
          { label: "Reseñas", value: negocio.totalResenas, color: "#10b981" },
        ].map((m) => (
          <div key={m.label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 mb-1">{m.label}</p>
            <p className="text-3xl font-bold" style={{ color: m.color }}>{m.value}</p>
          </div>
        ))}
      </div>

      {/* Rating */}
      {negocio.totalResenas > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6 flex items-center gap-4">
          <div>
            <p className="text-xs text-gray-500">Rating promedio</p>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-2xl font-bold" style={{ color: "var(--yellow, #f8c81c)" }}>
                {negocio.ratingPromedio.toFixed(1)}
              </span>
              <span className="text-yellow-400 text-xl">★</span>
              <span className="text-sm text-gray-400">/ 5</span>
            </div>
          </div>
          <Link
            href={`/${locale}/panel/negocio/resenas`}
            className="ml-auto text-xs font-medium px-3 py-1.5 rounded-lg border"
            style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
          >
            Ver reseñas
          </Link>
        </div>
      )}

      {/* QR del pasaporte digital */}
      {qrPasaporte && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-6 flex flex-col sm:flex-row gap-5 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/qr/${qrPasaporte.slugCorto}?locale=${locale}`}
            alt="Código QR del pasaporte RutaMisti"
            className="size-40 rounded-xl border border-gray-100"
          />
          <div className="flex-1 text-center sm:text-left">
            <h2 className="font-semibold" style={{ color: "var(--primary-dark)" }}>Tu QR del Pasaporte RutaMisti</h2>
            <p className="text-sm text-gray-500 mt-1">
              Imprímelo y ponlo en tu local. Los turistas lo escanean para ganar un sello y juntar recompensas.
            </p>
            <div className="flex justify-center sm:justify-start gap-6 mt-3 text-sm">
              <span><strong className="text-lg" style={{ color: "var(--primary)" }}>{qrPasaporte.escaneos}</strong> escaneos</span>
              <span><strong className="text-lg" style={{ color: "var(--primary)" }}>{sellosEntregados}</strong> sellos entregados</span>
            </div>
            <a
              href={`/api/qr/${qrPasaporte.slugCorto}?locale=${locale}`}
              download={`rutamisti-qr-${negocio.slug}.png`}
              className="inline-block mt-4 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--primary)" }}
            >
              Descargar QR para imprimir
            </a>
          </div>
        </div>
      )}

      {/* Últimas reservas */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-sm">Últimas reservas</h2>
          <Link
            href={`/${locale}/panel/negocio/reservas`}
            className="text-xs font-medium"
            style={{ color: "var(--primary)" }}
          >
            Ver todas →
          </Link>
        </div>

        {ultimasReservas.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            No hay reservas aún.
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {ultimasReservas.map((r) => (
              <div key={r.id} className="flex items-center gap-4 px-5 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{r.nombreContacto}</p>
                  <p className="text-xs text-gray-400">{r.fecha} · {r.hora} · {r.personas} persona{r.personas !== 1 ? "s" : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-mono font-semibold"
                    style={{ color: "var(--primary-dark)" }}
                  >
                    {r.codigo}
                  </span>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: ESTADO_COLOR[r.estado] ?? "#6b7280" }}
                  >
                    {r.estado}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Link al perfil público */}
      {negocio.estado === "aprobado" && (
        <div className="mt-6 text-center">
          <Link
            href={`/${locale}/negocio/${negocio.slug}`}
            target="_blank"
            className="text-sm font-medium underline"
            style={{ color: "var(--primary)" }}
          >
            Ver mi perfil público →
          </Link>
        </div>
      )}
    </div>
  );
}
