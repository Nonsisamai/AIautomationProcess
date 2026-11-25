import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { sql } from "./db";
import { features } from "./config";

const COOKIE = "hk_session";

export type Role = "client" | "lawyer" | "admin";
export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  lawyerStatus: "pending" | "approved" | "rejected" | "suspended" | null;
  unread: number;
};

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET musí mať aspoň 32 znakov");
  return new TextEncoder().encode(s);
}

export async function createSession(userId: string, sessionVersion: number) {
  const token = await new SignJWT({ uid: userId, sv: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/** Aktuálny používateľ (raz za požiadavku, výsledok sa zdieľa medzi layoutom a stránkou). */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  if (!features.db()) return null;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  let uid: string, sv: number;
  try {
    const { payload } = await jwtVerify(token, secret());
    uid = String(payload.uid);
    sv = Number(payload.sv ?? 0);
  } catch {
    return null;
  }
  const rows = await sql<SessionUser[]>`
    SELECT u.id, u.email, u.name, u.role, lp.status AS "lawyerStatus",
           (SELECT count(*)::int FROM notifications n WHERE n.user_id = u.id AND n.read_at IS NULL) AS unread
    FROM users u LEFT JOIN lawyer_profiles lp ON lp.user_id = u.id
    WHERE u.id = ${uid} AND u.session_version = ${sv}`;
  return rows[0] ?? null;
});

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/prihlasenie");
  if (roles && !roles.includes(user.role)) redirect(homeFor(user.role));
  return user;
}

export async function requireApprovedLawyer(): Promise<SessionUser> {
  const user = await requireUser(["lawyer"]);
  if (user.lawyerStatus !== "approved") redirect("/advokat");
  return user;
}

export function homeFor(role: Role) {
  return role === "lawyer" ? "/advokat" : role === "admin" ? "/admin" : "/prehlad";
}
