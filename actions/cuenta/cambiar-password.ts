"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z
  .object({
    actual: z.string().min(1, "Escribe tu contraseña actual"),
    nueva: z.string().min(8, "La nueva contraseña debe tener al menos 8 caracteres").max(100),
    confirmar: z.string(),
  })
  .refine((d) => d.nueva === d.confirmar, { message: "Las contraseñas nuevas no coinciden" })
  .refine((d) => d.nueva !== d.actual, { message: "La nueva contraseña debe ser distinta a la actual" });

export async function cambiarPassword(data: unknown): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Inicia sesión" };

  const parsed = schema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { password: true } });
  if (!user?.password) return { error: "Esta cuenta no tiene contraseña" };

  const ok = await bcrypt.compare(parsed.data.actual, user.password);
  if (!ok) return { error: "La contraseña actual no es correcta" };

  await prisma.user.update({
    where: { id: session.user.id },
    data: { password: await bcrypt.hash(parsed.data.nueva, 12) },
  });
  return { success: true };
}
