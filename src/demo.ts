// Scripted walk-through for the demo video: what an agent can and cannot do.
import { connect, call } from "./client.js";

const step = (t: string) => console.log(`\n\x1b[1m▶ ${t}\x1b[0m`);
const show = (s: string) => console.log(s.split("\n").map((l) => "  " + l).join("\n"));

const client = await connect();

step("1. The agent sees only these tools");
const { tools } = await client.listTools();
for (const t of tools) console.log(`  - ${t.name}: ${t.description}`);

step("2. Read: which invoices are more than 20 days overdue?");
show(await call(client, "list_overdue_invoices", { min_days: 20 }));

step("3. Read: find the customer (email comes back masked)");
show(await call(client, "find_customer", { query: "Blue Fern" }));

step("4. Write, preview first: dry_run=true saves nothing");
show(await call(client, "draft_email", {
  customer_id: "C-002", subject: "Invoice F-501 reminder",
  body: "Hello, invoice F-501 is 25 days past due. Can you confirm the payment date?",
  dry_run: true, agent: "demo-client",
}));

step("5. Write for real: the email is only a draft for a person to approve");
show(await call(client, "draft_email", {
  customer_id: "C-002", subject: "Invoice F-501 reminder",
  body: "Hello, invoice F-501 is 25 days past due. Can you confirm the payment date?",
  dry_run: false, agent: "demo-client",
}));

step("6. Bad input is rejected with a clear reason");
show(await call(client, "get_order", { order_id: "1002; DROP TABLE orders" }));

step("7. There is no tool to send, delete or run free SQL");
try {
  await client.callTool({ name: "run_sql", arguments: { sql: "SELECT * FROM customers" } });
} catch (e) {
  show(`Rejected by the gateway: ${(e as Error).message}`);
}

await client.close();
