import type { SquarespaceOrder, SquarespaceOrderMoney } from "./squarespace";

/** Pure helpers for reading a Squarespace order, shared by the hub import and the Olympiad leaderboard. */
export function normalizeLabel(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function textValue(value: unknown) {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value).trim();
  return JSON.stringify(value);
}

export function cleanAttributionValue(value: string | null) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const normalized = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (
    normalized === "no member referral" ||
    normalized === "no saguaro referral" ||
    normalized === "no referral" ||
    normalized === "no team referral" ||
    normalized === "none"
  ) {
    return null;
  }

  return trimmed;
}

export function moneyValue(money: SquarespaceOrderMoney | null | undefined) {
  const value = money?.value;
  if (value == null) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isInvoicedOrder(order: SquarespaceOrder) {
  return (order.discountLines ?? []).some((discount) =>
    [discount.name, discount.description, discount.promoCode].some(
      (value) => typeof value === "string" && value.trim().toLowerCase() === "invoice"
    )
  );
}
