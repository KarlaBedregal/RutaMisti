"use server";

import { randomBytes } from "crypto";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DIAS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"] as const;
const hora = z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida");

const schema = z.object({
  nombre: z.string().trim().min(3, "El nombre debe tener al menos 3 letras").max(80),
  categoriaSlug: z.string().min(1, "Escoge una categoría"),
  distrito: z.string().trim().min(2, "Escoge o escribe el distrito").max(60),
  direccion: z.string().trim().min(5, "Escribe la dirección").max(200),
  descripcionEs: z.string().trim().min(20, "Cuéntanos un poco más (mínimo 20 letras)").max(1000),
  descripcionEn: z.string().trim().max(1000).optional(),
  whatsapp: z
    .string()
    .trim()
    .regex(/^\+?\d{9,15}$/, "WhatsApp inválido (ej. 951234567)"),
  rangoPrecio: z.coerce.number().int().min(1).max(3),
  aceptaYape: z.boolean(),
  aceptaTarjeta: z.boolean(),
  idiomas: z.array(z.enum(["es", "en"])).min(1),
  dias: z.array(z.enum(DIAS)).min(1, "Marca al menos un día de atención"),
  abre: hora,
  cierra: hora,
  servicios: z
    .array(
      z.object({
        nombre: z.string().trim().min(2, "Pon nombre a cada servicio").max(80),
        precio: z.coerce.number().min(0, "Precio inválido").max(5000),
        duracionMin: z.coerce.number().int().min(0).max(1440).optional(),
      })
    )
    .min(1, "Agrega al menos un servicio o plato")
    .max(8),
});

export type RegistrarNegocioInput = z.input<typeof schema>;

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

/**
 * Crea el negocio del usuario que inició sesión (queda "pendiente" hasta que un admin lo apruebe)
 * y convierte su cuenta en cuenta de negocio.
 */
export async function registrarNegocio(
  data: unknown
): Promise<{ success: true; slug: string } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Inicia sesión para registrar tu negocio" };
  if (session.user.rol === "admin") return { error: "Las cuentas de administrador no pueden registrar negocios" };

  const parsed = schema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const d = parsed.data;

  if (d.abre >= d.cierra) return { error: "La hora de cierre debe ser después de la de apertura" };

  const yaTiene = await prisma.negocio.findFirst({ where: { ownerId: session.user.id }, select: { id: true } });
  if (yaTiene) return { error: "YA_TIENE_NEGOCIO" };

  const categoria = await prisma.categoria.findUnique({ where: { slug: d.categoriaSlug }, select: { id: true } });
  if (!categoria) return { error: "Categoría inválida" };

  // Slug único
  const base = slugify(d.nombre) || "negocio";
  const existe = await prisma.negocio.findUnique({ where: { slug: base }, select: { id: true } });
  const slug = existe ? `${base}-${randomBytes(2).toString("hex")}` : base;

  const horario = JSON.stringify(
    Object.fromEntries(
      DIAS.map((dia) => [
        dia,
        d.dias.includes(dia) ? { abre: d.abre, cierra: d.cierra, cerrado: false } : { abre: "00:00", cierra: "00:00", cerrado: true },
      ])
    )
  );

  const userId = session.user.id;
  await prisma.$transaction([
    prisma.negocio.create({
      data: {
        ownerId: userId,
        categoriaId: categoria.id,
        nombre: d.nombre,
        slug,
        descripcionEs: d.descripcionEs,
        descripcionEn: d.descripcionEn || null,
        direccion: d.direccion,
        distrito: d.distrito,
        whatsapp: d.whatsapp,
        rangoPrecio: d.rangoPrecio,
        aceptaYape: d.aceptaYape,
        aceptaTarjeta: d.aceptaTarjeta,
        idiomasAtencion: JSON.stringify(d.idiomas),
        horario,
        estado: "pendiente",
        servicios: {
          create: d.servicios.map((s) => ({
            nombreEs: s.nombre,
            precio: s.precio,
            duracionMin: s.duracionMin ? s.duracionMin : null,
          })),
        },
      },
    }),
    // La cuenta pasa a ser de negocio (si era turista)
    prisma.user.update({ where: { id: userId }, data: { rol: "negocio" } }),
  ]);

  return { success: true, slug };
}
