"use server";

import { del } from "@vercel/blob";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MAX_FOTOS = 8;
type Res = { success: true } | { error: string };

async function negocioDelUsuario(negocioId: string) {
  const session = await auth();
  if (!session?.user?.id) return null;
  return prisma.negocio.findFirst({ where: { id: negocioId, ownerId: session.user.id }, select: { id: true } });
}

/** Solo se aceptan URLs del almacenamiento de Vercel Blob (no cualquier enlace). */
function esUrlDeBlob(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

/** Guarda en la base la foto que el navegador acaba de subir a Vercel Blob. */
export async function guardarFoto(data: unknown): Promise<Res> {
  const parsed = z.object({ negocioId: z.string(), url: z.string().url() }).safeParse(data);
  if (!parsed.success || !esUrlDeBlob(parsed.data.url)) return { error: "Foto inválida" };
  const negocio = await negocioDelUsuario(parsed.data.negocioId);
  if (!negocio) return { error: "No tienes permiso para este negocio" };

  const total = await prisma.fotoNegocio.count({ where: { negocioId: negocio.id } });
  if (total >= MAX_FOTOS) return { error: `Máximo ${MAX_FOTOS} fotos` };

  await prisma.fotoNegocio.create({
    data: { negocioId: negocio.id, url: parsed.data.url, orden: total, esPortada: total === 0 },
  });
  return { success: true };
}

/** Marca una foto como portada (la que sale en tarjetas, planificador y pasaporte). */
export async function marcarPortada(data: unknown): Promise<Res> {
  const parsed = z.object({ fotoId: z.string() }).safeParse(data);
  if (!parsed.success) return { error: "Datos inválidos" };
  const foto = await prisma.fotoNegocio.findUnique({ where: { id: parsed.data.fotoId }, select: { negocioId: true } });
  if (!foto || !(await negocioDelUsuario(foto.negocioId))) return { error: "No tienes permiso" };

  // La portada también pasa a ser la primera (orden 0), porque así la eligen las páginas
  const fotos = await prisma.fotoNegocio.findMany({ where: { negocioId: foto.negocioId }, orderBy: { orden: "asc" }, select: { id: true } });
  const nuevoOrden = [parsed.data.fotoId, ...fotos.map((f) => f.id).filter((id) => id !== parsed.data.fotoId)];
  await prisma.$transaction(
    nuevoOrden.map((id, i) =>
      prisma.fotoNegocio.update({ where: { id }, data: { orden: i, esPortada: i === 0 } })
    )
  );
  return { success: true };
}

/** Borra la foto de la base y del almacenamiento. */
export async function eliminarFoto(data: unknown): Promise<Res> {
  const parsed = z.object({ fotoId: z.string() }).safeParse(data);
  if (!parsed.success) return { error: "Datos inválidos" };
  const foto = await prisma.fotoNegocio.findUnique({
    where: { id: parsed.data.fotoId },
    select: { id: true, url: true, negocioId: true, esPortada: true },
  });
  if (!foto || !(await negocioDelUsuario(foto.negocioId))) return { error: "No tienes permiso" };

  await prisma.fotoNegocio.delete({ where: { id: foto.id } });
  if (esUrlDeBlob(foto.url) && process.env.BLOB_READ_WRITE_TOKEN) {
    await del(foto.url).catch(() => {}); // si falla, la foto ya no se muestra igual
  }

  // Reordenar y asegurar que siempre haya una portada
  const restantes = await prisma.fotoNegocio.findMany({ where: { negocioId: foto.negocioId }, orderBy: { orden: "asc" }, select: { id: true } });
  await prisma.$transaction(
    restantes.map((f, i) => prisma.fotoNegocio.update({ where: { id: f.id }, data: { orden: i, esPortada: i === 0 } }))
  );
  return { success: true };
}
