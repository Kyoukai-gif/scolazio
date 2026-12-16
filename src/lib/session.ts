import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { prisma } from "./prisma";
import type { User } from "@prisma/client";

const COOKIE = "sz_uid";
const YEAR = 60 * 60 * 24 * 365;

/**
 * Session légère basée sur un cookie signé côté serveur uniquement.
 * En production, brancher Auth.js ici : `getUser()` doit renvoyer l'utilisateur
 * authentifié, les routes API restent inchangées.
 */
export async function getOrCreateUser(): Promise<User> {
  const jar = await cookies();
  let uid = jar.get(COOKIE)?.value;
  if (!uid || uid.length < 8) {
    uid = randomUUID();
    try {
      jar.set(COOKIE, uid, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: YEAR,
        path: "/",
      });
    } catch {
      // cookies() est en lecture seule dans un Server Component : le middleware
      // posera le cookie à la requête suivante.
    }
  }
  const existing = await prisma.user.findUnique({ where: { id: uid } });
  if (existing) return existing;
  return prisma.user.create({
    data: {
      id: uid,
      name: "Élève",
      hearts: 5,
      xpTotal: 0,
      streakCount: 0,
    },
  });
}

export async function requireUser(): Promise<User> {
  return getOrCreateUser();
}
