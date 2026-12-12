import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MAX_FOTOS = 8;

/**
 * Entrega un token temporal para que el navegador suba la foto directo a Vercel Blob.
 * Solo el dueño del negocio puede subir fotos a su negocio.
 * Requiere la variable BLOB_READ_WRITE_TOKEN (se crea al conectar un Blob Store en Vercel).
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "SIN_ALMACENAMIENTO" }, { status: 503 });
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const respuesta = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const session = await auth();
        if (!session?.user?.id) throw new Error("No autenticado");

        const negocioId = clientPayload ?? "";
        const negocio = await prisma.negocio.findFirst({
          where: { id: negocioId, ownerId: session.user.id },
          select: { id: true, _count: { select: { fotos: true } } },
        });
        if (!negocio) throw new Error("No tienes permiso para este negocio");
        if (negocio._count.fotos >= MAX_FOTOS) throw new Error(`Máximo ${MAX_FOTOS} fotos`);

        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 5 * 1024 * 1024, // 5 MB
          addRandomSuffix: true,
          tokenPayload: negocioId,
        };
      },
    });
    return NextResponse.json(respuesta);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
