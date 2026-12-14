// Smoke test: proves the safety rules hold against a live gateway.
// Run: MCP_URL=... MCP_TOKEN=... npm test
import assert from "node:assert/strict";
import { connect, call } from "./client.js";

const client = await connect();
const results: Array<[string, boolean, string?]> = [];
async function check(name: string, fn: () => Promise<void>) {
  try { await fn(); results.push([name, true]); }
  catch (e) { results.push([name, false, (e as Error).message]); }
}

await check("exposes exactly the 5 allowed tools", async () => {
  const names = (await client.listTools()).tools.map((t) => t.name).sort();
  assert.deepEqual(names, ["create_task", "draft_email", "find_customer", "get_order", "list_overdue_invoices"]);
});
await check("read tool returns data", async () => {
  assert.match(await call(client, "get_order", { order_id: "O-1002" }), /in_transit/);
});
await check("contact data is masked", async () => {
  const r = await call(client, "find_customer", { query: "C-002" });
  assert.match(r, /p\*\*\*@bluefern\.example/);
  assert.doesNotMatch(r, /purchasing@/);
});
await check("bad format is rejected", async () => {
  assert.match(await call(client, "get_order", { order_id: "1002 OR 1=1" }), /^Error: .*O-1001/);
});
await check("missing field is rejected", async () => {
  assert.match(await call(client, "find_customer", { query: "" }), /^Error: Missing "query"/);
});
await check("dry run saves nothing", async () => {
  const r = await call(client, "create_task", { title: "Call Andes Bakery", dry_run: true, agent: "smoke-test" });
  assert.match(r, /would_create/);
  assert.match(r, /dry run: nothing was saved/);
});
await check("email is a draft, never sent", async () => {
  const r = await call(client, "draft_email", { customer_id: "C-001", subject: "Test", body: "Test", dry_run: false, agent: "smoke-test" });
  assert.match(r, /pending_approval/);
});
await check("unknown customer is rejected on write", async () => {
  assert.match(await call(client, "draft_email", { customer_id: "C-999", subject: "x", body: "x", dry_run: true }), /^Error: Customer C-999 does not exist/);
});
await check("tools outside the list do not exist", async () => {
  await assert.rejects(client.callTool({ name: "delete_customer", arguments: { customer_id: "C-001" } }));
});

await client.close();
for (const [n, ok, msg] of results) console.log(`${ok ? "✔" : "✘"} ${n}${msg ? `\n    ${msg}` : ""}`);
const failed = results.filter((r) => !r[1]).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
