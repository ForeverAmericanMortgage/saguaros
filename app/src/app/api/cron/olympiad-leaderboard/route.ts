import { NextRequest, NextResponse } from "next/server";
import { leaderboardConfig } from "@/lib/integrations/olympiad-leaderboard-model";
import { syncOlympiadLeaderboard } from "@/lib/integrations/olympiad-leaderboard-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const config = leaderboardConfig(process.env);
    if (!config) return NextResponse.json({ ok: true, skipped: "Olympiad leaderboard sync is switched off." });
    const maxPages = Number.parseInt(process.env.SQUARESPACE_CRON_MAX_PAGES ?? "", 10);
    const result = await syncOlympiadLeaderboard(config, maxPages > 0 ? maxPages : 2);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Olympiad leaderboard sync failed", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
