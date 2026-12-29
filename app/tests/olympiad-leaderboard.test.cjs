/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const root = path.resolve(__dirname, "../src/lib/integrations");
function load(name, stubs = {}, globals = {}) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(root, name + ".ts"), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(`(function(require,module,exports){${code}\n})`, { console, ...globals })((id) => (id === "server-only" ? {} : id.startsWith("node:") ? require(id) : stubs[id] ?? load(id.replace("./", ""), stubs)), mod, mod.exports);
  return mod.exports;
}
const plain = (value) => JSON.parse(JSON.stringify(value));
const { leaderboardOrder, leaderboardConfig, leaderboardFingerprint } = load("olympiad-leaderboard-model");
const usd = (value) => ({ value, currency: "USD" });
const line = (team, label = "Olympiad Team") => ({ productName: "Beer Garden Ticket", quantity: 1, unitPricePaid: usd("100.00"), customizations: [{ label: "Saguaros Club Member", value: "Sam Jones" }, ...(team === undefined ? [] : [{ label, value: team }])] });
const row = (order = {}, state = "PAID") => ({
  squarespace_order_id: "abc", order_number: "1042", created_on: "2027-02-01T00:00:00Z", modified_on: "2027-02-02T00:00:00Z", payment_state: state, referring_member_raw: "Sam Jones",
  customer_name: "Pat Buyer", customer_email: "pat@example.test",
  raw_payload: { id: "abc", customerEmail: "pat@example.test", billingAddress: { firstName: "Pat", lastName: "Buyer" }, grandTotal: usd("100.10"), subtotal: usd("100.10"), refundedTotal: usd("0.00"), lineItems: [line("Acme")], ...order },
});

test("Only the fields the leaderboard needs leave the hub", () => {
  assert.deepEqual(plain(leaderboardOrder(row())), { order_id: "abc", order_number: "1042", team: "Acme", member: "Sam Jones", paid_cents: 10010, refunded_cents: 0, payment: "paid", mixed: false, modified_at: "2027-02-02T00:00:00Z" });
});
test("Orders for other events, test orders and other currencies are ignored", () => {
  assert.equal(leaderboardOrder(row({ lineItems: [line(undefined)] })), null);
  assert.equal(leaderboardOrder(row({ lineItems: [line("Acme", "ABC Team")] })), null);
  assert.equal(leaderboardOrder(row({ lineItems: [line(undefined)], formSubmission: [{ label: "Olympiad Team", value: "No team referral" }] })), null);
  assert.equal(leaderboardOrder(row({ testmode: true })), null);
  assert.equal(leaderboardOrder(row({ grandTotal: { value: "5", currency: "CAD" } })), null);
});
test("A team chosen at checkout counts, and a blank team on an Olympiad item goes to review", () => {
  assert.equal(leaderboardOrder(row({ lineItems: [line(undefined)], formSubmission: [{ label: "Olympiad Team:", value: "Acme" }] })).team, "Acme");
  assert.equal(leaderboardOrder(row({ lineItems: [line("No Team Referral")] })).team, "");
});
test("Orders that cannot be credited to one team are marked mixed", () => {
  const mixed = (lineItems, extra) => leaderboardOrder(row({ lineItems, ...extra })).mixed;
  assert.equal(mixed([line("Acme"), line("acme")]), false);
  assert.equal(mixed([line("Acme"), line("Beta")]), true);
  assert.equal(mixed([line("Acme"), line("No team referral")]), true);
  assert.equal(mixed([line("Acme"), line(undefined)]), true);
  assert.equal(mixed([line("Acme"), { ...line(undefined), unitPricePaid: usd("0") }]), false);
  assert.equal(mixed([line("Acme")], { formSubmission: [{ label: "Olympiad Team", value: "Beta" }] }), true);
});
test("Refunds carry the amount that went back", () => {
  assert.equal(leaderboardOrder(row({ refundedTotal: usd("40.05") }, "REFUNDED")).refunded_cents, 4005);
  assert.equal(leaderboardOrder(row({ refundedTotal: usd("100.10") }, "REFUNDED")).refunded_cents, 10010);
  assert.equal(leaderboardOrder(row({ refundedTotal: null }, "REFUNDED")).refunded_cents, 10010);
  assert.equal(leaderboardOrder(row({}, "REFUND_FAILED")).refunded_cents, 0);
});
test("Unpaid and invoiced orders are labelled so they wait", () => {
  for (const state of ["PENDING", "PARTIALLY_PAID", "NOT_CHARGED", "AUTHORIZED", "FAILED", null]) assert.equal(leaderboardOrder(row({}, state)).payment, "unpaid", String(state));
  const invoice = leaderboardOrder(row({ grandTotal: usd("0.00"), subtotal: usd("1000.00"), discountLines: [{ promoCode: "INVOICE" }] }));
  assert.equal(invoice.payment, "invoice");
  assert.equal(invoice.paid_cents, 100000);
});

const env = { SUPABASE_SERVICE_ROLE_KEY: "k".repeat(40) };
test("The key comes from the hub's own secret, never equals it, and only orders from the sales start are read", () => {
  const config = leaderboardConfig(env);
  assert.match(config.secret, /^[0-9a-f]{64}$/);
  assert.equal(config.secret, leaderboardConfig(env).secret);
  assert.notEqual(config.secret, leaderboardConfig({ SUPABASE_SERVICE_ROLE_KEY: "j".repeat(40) }).secret);
  assert.notEqual(leaderboardFingerprint(config.secret), config.secret);
  assert.equal(config.startAt, "2026-12-28T07:00:00.000Z");
  assert.equal(leaderboardConfig({ ...env, OLYMPIAD_LEADERBOARD_SYNC_ENABLED: "false" }), null);
  assert.throws(() => leaderboardConfig({}));
});

function sync(rows, answer) {
  const calls = [], ingests = [], ranges = [];
  const query = { select: () => query, eq: () => query, gte: () => query, order: () => query, range: async (a, b) => { ranges.push([a, b]); return { data: rows.slice(a, b + 1), error: null }; } };
  const { syncOlympiadLeaderboard } = load("olympiad-leaderboard-sync", {
    "@/lib/supabase-admin": { createSupabaseAdminClient: () => ({ from: () => query }) },
    "./squarespace-order-ingest": { ingestSquarespaceOrders: async (options) => { ingests.push(options); } },
  }, { process: { env: {} }, AbortSignal, fetch: async (url, init) => {
    const { orders } = JSON.parse(init.body);
    calls.push({ url, key: init.headers.authorization, orders });
    const { status = 200, data } = answer(orders);
    return { status, ok: status < 300, json: async () => data };
  } });
  return syncOlympiadLeaderboard(leaderboardConfig(env), 2).then((result) => ({ result, calls, ingests, ranges }));
}
test("Every page is read and sent in batches, and refunds are fetched without new alerts", async () => {
  const rows = Array.from({ length: 501 }, (_, i) => ({ ...row(), squarespace_order_id: `o${i}` }));
  const { result, calls, ingests } = await sync(rows, (orders) => ({ data: { enabled: true, counted: orders.length, held: 0, off: 0, stale: 0 } }));
  assert.deepEqual(calls.map((call) => call.orders.length), [200, 200, 101]);
  assert.equal(result.counted, 501);
  assert.equal(new Set(calls.flatMap((call) => call.orders.map((order) => order.order_id))).size, 501);
  assert.equal(JSON.stringify(calls).includes("pat@example.test"), false);
  assert.deepEqual(ingests.map((o) => [o.paymentStates, o.sendEmailAlerts]), [["PAID", true], ["REFUNDED,REFUND_PENDING,REFUND_FAILED", false]]);
});
test("A refusal is an error, and a switched-off receiver is reported", async () => {
  await assert.rejects(sync([row()], () => ({ status: 401 })), (error) => {
    const { secret } = leaderboardConfig(env);
    return error.message.includes(leaderboardFingerprint(secret)) && !error.message.includes(secret);
  });
  await assert.rejects(sync([row()], () => ({ status: 502 })), /502/);
  assert.equal((await sync([row()], () => ({ data: { enabled: false } }))).result.receiving, false);
});
