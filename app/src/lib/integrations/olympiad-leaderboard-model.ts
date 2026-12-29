import { createHash, createHmac } from "node:crypto";
import type { SquarespaceFormItem, SquarespaceOrder } from "./squarespace";
import { cleanAttributionValue, isInvoicedOrder, moneyValue, normalizeLabel, textValue } from "./squarespace-order-fields";

/** Everything the Olympiad database receives about an order. No buyer name, email, address or product. */
export interface LeaderboardOrder {
  order_id: string;
  order_number: string;
  team: string;
  member: string;
  paid_cents: number;
  refunded_cents: number;
  payment: "paid" | "unpaid" | "invoice";
  mixed: boolean;
  modified_at: string;
}

export interface HubOrderRow {
  squarespace_order_id: string;
  order_number: string | null;
  created_on: string | null;
  modified_on: string | null;
  payment_state: string | null;
  referring_member_raw: string | null;
  raw_payload: SquarespaceOrder;
}

// Squarespace reports any refund, partial or full, as REFUNDED. The amounts say how much came back.
const PAID_STATES = new Set(["PAID", "REFUNDED", "REFUND_PENDING", "REFUND_FAILED"]);

const toCents = (dollars: number) => Math.round(dollars * 100);

/** undefined when the Olympiad Team question is absent, "" when it was left blank or answered "no team". */
function olympiadTeam(items: SquarespaceFormItem[] | null | undefined) {
  const answers = (items ?? []).filter((item) => normalizeLabel(textValue(item.label)).includes("olympiadteam"));
  if (!answers.length) return undefined;
  return answers.map((item) => cleanAttributionValue(textValue(item.value))).find(Boolean) ?? "";
}

/** The leaderboard's view of one hub order, or null when it is not a real Olympiad order in US dollars. */
export function leaderboardOrder(row: HubOrderRow): LeaderboardOrder | null {
  const order = row.raw_payload;
  if (!order || order.testmode || (order.grandTotal?.currency ?? "USD") !== "USD") return null;

  // The store also sells other events, so an order counts only when it carries an Olympiad Team question.
  const lines = (order.lineItems ?? []).map((item) => ({
    team: olympiadTeam(item.customizations),
    priced: moneyValue(item.unitPricePaid) > 0,
  }));
  const checkoutTeam = olympiadTeam(order.formSubmission);
  const lineTeams = lines.flatMap((line) => (line.team === undefined ? [] : [line.team]));
  // A blank checkout question appears on every store order, so only a real answer there counts.
  if (!lineTeams.length && !checkoutTeam) return null;

  const teams = [...new Map([...lineTeams, ...(checkoutTeam ? [checkoutTeam] : [])]
    .map((team) => [team.toLowerCase(), team])).values()];
  const named = teams.filter(Boolean);
  const otherItems = lineTeams.length > 0 && lines.some((line) => line.team === undefined && line.priced);
  const mixed = named.length > 1 || (lineTeams.includes("") && named.length > 0) || otherItems;

  const invoiced = isInvoicedOrder(order);
  const paidCents = toCents(moneyValue(invoiced ? order.subtotal : order.grandTotal));
  if (paidCents < 0) return null;
  const state = (row.payment_state ?? "").toUpperCase();
  let refundedCents = Math.min(Math.max(toCents(moneyValue(order.refundedTotal)), 0), paidCents);
  // A refund with no amount is treated as a full refund, so the board never shows money that went back.
  if (state === "REFUNDED" && refundedCents === 0) refundedCents = paidCents;

  const modifiedAt = row.modified_on ?? row.created_on;
  if (!modifiedAt) return null;
  return {
    order_id: row.squarespace_order_id.slice(0, 200),
    order_number: (row.order_number ?? "").slice(0, 60),
    team: named.join(" / ").slice(0, 500),
    member: (row.referring_member_raw ?? "").slice(0, 500),
    paid_cents: paidCents,
    refunded_cents: refundedCents,
    payment: invoiced ? "invoice" : PAID_STATES.has(state) ? "paid" : "unpaid",
    mixed,
    modified_at: modifiedAt,
  };
}

/** First day of 2027 sales, Arizona time. Older orders belong to last season and are never sent. */
const SALES_START = "2026-12-28T00:00:00-07:00";
const RECEIVER = "https://scottsdaleolympiad.com/olympiad/api/squarespace-orders";

export interface LeaderboardConfig {
  receiver: string;
  secret: string;
  startAt: string;
}

/**
 * null when switched off with OLYMPIAD_LEADERBOARD_SYNC_ENABLED=false.
 * The key is worked out from a secret the hub already holds, so nobody has to make, copy or store one.
 * It is one-way: the key cannot be turned back into that secret.
 */
export function leaderboardConfig(env: Record<string, string | undefined>): LeaderboardConfig | null {
  if (env.OLYMPIAD_LEADERBOARD_SYNC_ENABLED === "false") return null;
  const hubSecret = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (hubSecret.length < 32) throw new Error("The hub's SUPABASE_SERVICE_ROLE_KEY is missing.");
  const secret = createHmac("sha256", hubSecret).update("olympiad-leaderboard-v1").digest("hex");
  return { receiver: RECEIVER, secret, startAt: new Date(SALES_START).toISOString() };
}

/** What the Olympiad database stores to recognise the hub. Safe to show: it does not reveal the key. */
export function leaderboardFingerprint(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}
