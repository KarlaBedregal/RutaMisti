import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/ingresar",
    error: "/ingresar",
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.rol = (user as { rol?: string }).rol ?? "turista";
        token.id = user.id;
      }
      // Al llamar update() desde el cliente (p. ej. tras registrar un negocio),
      // se vuelve a leer el rol desde la base de datos.
      if (trigger === "update" && token.id) {
        const fresco = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { rol: true },
        });
        if (fresco) token.rol = fresco.rol;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as { rol?: string }).rol = token.rol as string;
      }
      return session;
    },
  },
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        });
        if (!user || !user.password) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.password);
        if (!valid) return null;

        return user;
      },
    }),
  ],
});
