import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";

/**
 * Imagen PNG del QR de un negocio (para imprimir y pegar en el local).
 * GET /api/qr/<slugCorto>?locale=es → apunta a <SITE>/es/q/<slugCorto>
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const qr = await prisma.qrCode.findUnique({ where: { slugCorto: slug }, select: { id: true } });
  if (!qr) return new Response("QR no encontrado", { status: 404 });

  const url = new URL(req.url);
  const locale = url.searchParams.get("locale") === "en" ? "en" : "es";
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? url.origin;

  const png = await QRCode.toBuffer(`${base}/${locale}/q/${slug}`, {
    width: 800,
    margin: 2,
    color: { dark: "#5e0a20", light: "#ffffff" },
    errorCorrectionLevel: "M",
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="rutamisti-qr-${slug}.png"`,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
