import { NextResponse, after } from "next/server";
import { getUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { processCheck } from "@/lib/jobs";
import { isUuid } from "@/lib/util";

export const runtime = "nodejs";
export const maxDuration = 300;

/** Stav analýzy pre priebežné obnovovanie stránky. Ak úloha čaká na opakovanie, spustí ju. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  const { id } = await params;
  if (!user || !isUuid(id)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const [c] = await sql<{ status: string; error: string | null; due: boolean }[]>`
    SELECT status, error,
           ((status = 'queued' AND (next_attempt_at IS NULL OR next_attempt_at <= now() - interval '5 seconds'))
             OR (status = 'processing' AND locked_until < now())) AS due
    FROM checks WHERE id = ${id} AND user_id = ${user.id}`;
  if (!c) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (c.due) after(() => processCheck(id));
  return NextResponse.json({ status: c.status, error: c.status === "failed" ? c.error : null }, { headers: { "Cache-Control": "no-store" } });
}
