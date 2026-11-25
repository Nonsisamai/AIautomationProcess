import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { sql } from "./db";

const COOKIE = "zm_session";

export type Role = "client" | "lawyer" | "admin";
export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  lawyerStatus: "pending" | "approved" | "rejected" | null;
};

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET musí mať aspoň 32 znakov");
  return new TextEncoder().encode(s);
}

export async function createSession(userId: string) {
  const token = await new SignJWT({ uid: userId })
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

export async function getUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const uid = String(payload.uid);
    const rows = await sql<SessionUser[]>`
      SELECT u.id, u.email, u.name, u.role, lp.status AS "lawyerStatus"
      FROM users u LEFT JOIN lawyer_profiles lp ON lp.user_id = u.id
      WHERE u.id = ${uid}`;
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/prihlasenie");
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}

export async function requireApprovedLawyer(): Promise<SessionUser> {
  const user = await requireUser(["lawyer"]);
  if (user.lawyerStatus !== "approved") redirect("/advokat");
  return user;
}
