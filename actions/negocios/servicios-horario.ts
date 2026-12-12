"use server";

import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DIAS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"] as const;
const hora = z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida");

const schema = z.object({
  negocioId: z.string(),
  dias: z.array(z.enum(DIAS)).min(1, "Marca al menos un día de atención"),
  abre: hora,
  cierra: hora,
  servicios: z
    .array(
      z.object({
        id: z.string().optional(),
        nombre: z.string().trim().min(2, "Pon nombre a cada servicio").max(80),
        precio: z.coerce.number().min(0, "Precio inválido").max(5000),
        duracionMin: z.coerce.number().int().min(0).max(1440).optional(),
      })
    )
    .min(1, "Deja al menos un servicio o plato")
    .max(12),
});

/** Guarda horario y servicios. Los servicios quitados se desactivan (no se borran, por las reservas pasadas). */
export async function actualizarServiciosYHorario(data: unknown): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "No autenticado" };

  const parsed = schema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const d = parsed.data;
  if (d.abre >= d.cierra) return { error: "La hora de cierre debe ser después de la de apertura" };

  const negocio = await prisma.negocio.findFirst({
    where: { id: d.negocioId, ownerId: session.user.id },
    select: { id: true, servicios: { select: { id: true } } },
  });
  if (!negocio) return { error: "No tienes permiso para editar este negocio" };

  const idsPropios = new Set(negocio.servicios.map((s) => s.id));
  const idsEnviados = new Set(d.servicios.map((s) => s.id).filter((id): id is string => !!id && idsPropios.has(id)));

  const horario = JSON.stringify(
    Object.fromEntries(
      DIAS.map((dia) => [
        dia,
        d.dias.includes(dia) ? { abre: d.abre, cierra: d.cierra, cerrado: false } : { abre: "00:00", cierra: "00:00", cerrado: true },
      ])
    )
  );

  await prisma.$transaction([
    prisma.negocio.update({ where: { id: negocio.id }, data: { horario } }),
    // Desactivar los que ya no están
    prisma.servicio.updateMany({
      where: { negocioId: negocio.id, id: { notIn: [...idsEnviados] } },
      data: { activo: false },
    }),
    // Actualizar existentes y crear nuevos
    ...d.servicios.map((s) => {
      const datos = { nombreEs: s.nombre, precio: s.precio, duracionMin: s.duracionMin ? s.duracionMin : null, activo: true };
      return s.id && idsPropios.has(s.id)
        ? prisma.servicio.update({ where: { id: s.id }, data: datos })
        : prisma.servicio.create({ data: { ...datos, negocioId: negocio.id } });
    }),
  ]);

  return { success: true };
}
