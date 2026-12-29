import "server-only";

import { createClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { ingestSquarespaceOrders } from "./squarespace-order-ingest";
import { leaderboardOrder, type HubOrderRow, type LeaderboardConfig, type LeaderboardOrder } from "./olympiad-leaderboard-model";

const PAGE = 500;
const BATCH = 200;

async function readOlympiadOrders(startAt: string) {
  const supabase = createSupabaseAdminClient();
  const orders: LeaderboardOrder[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("squarespace_orders")
      .select("squarespace_order_id, order_number, created_on, modified_on, payment_state, referring_member_raw, raw_payload")
      .eq("source_key", "main")
      .gte("created_on", startAt)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as HubOrderRow[];
    orders.push(...rows.flatMap((row) => leaderboardOrder(row) ?? []));
    if (rows.length < PAGE) return orders;
  }
}

/** Refreshes the hub's orders, then sends the current state of every Olympiad order. Safe to repeat. */
export async function syncOlympiadLeaderboard(config: LeaderboardConfig, maxPages: number) {
  // New paid orders, exactly as the hourly import does it, so member alerts still go out once.
  await ingestSquarespaceOrders({
    sendEmailAlerts: true,
    paymentStates: process.env.SQUARESPACE_CRON_PAYMENT_STATES ?? "PAID",
    maxPages,
    emailAlertsStartAt: process.env.SQUARESPACE_ALERTS_START_AT ?? null,
  });
  // The hourly import asks only for PAID, and any refund changes that state, so refunds are fetched here.
  await ingestSquarespaceOrders({
    sendEmailAlerts: false,
    paymentStates: "REFUNDED,REFUND_PENDING,REFUND_FAILED",
    maxPages,
  });

  const orders = await readOlympiadOrders(config.startAt);
  const olympiad = createClient(config.url, config.publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const totals = { sent: orders.length, counted: 0, held: 0, off: 0, stale: 0 };
  for (let index = 0; index < orders.length || index === 0; index += BATCH) {
    const { data, error } = await olympiad.rpc("receive_squarespace_orders", {
      p_key: config.secret,
      p_orders: orders.slice(index, index + BATCH),
    });
    if (error) throw new Error(`The Olympiad database refused the orders (${error.code}).`);
    if (!data?.enabled) return { ...totals, sent: 0, receiving: false };
    totals.counted += data.counted;
    totals.held += data.held;
    totals.off += data.off;
    totals.stale += data.stale;
  }
  return { ...totals, receiving: true };
}
