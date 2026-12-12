export const instant = false;

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** /panel: lleva a cada quien a su lugar. */
export default async function PanelIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/${locale}/ingresar`);
  if (session.user.rol === "admin") redirect(`/${locale}/admin`);
  const negocio = await prisma.negocio.findFirst({ where: { ownerId: session.user.id }, select: { id: true } });
  redirect(negocio ? `/${locale}/panel/negocio` : `/${locale}/panel/registrar-negocio`);
}
