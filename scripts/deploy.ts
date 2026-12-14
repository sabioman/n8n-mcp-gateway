// Import both workflows into your n8n with its public API and link them.
// N8N_URL=https://n8n.example.com N8N_API_KEY=... npm run deploy
// Then: open "MCP gateway – door", pick the Bearer credential (or OAuth2), and activate it.
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const base = process.env.N8N_URL?.replace(/\/$/, "");
const key = process.env.N8N_API_KEY;
if (!base || !key) throw new Error("Set N8N_URL and N8N_API_KEY");

async function api(method: string, path: string, body?: unknown) {
  const res = await fetch(`${base}/api/v1${path}`, {
    method,
    headers: { "X-N8N-API-KEY": key!, "Content-Type": "application/json", Accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.json() as Promise<{ id: string }>;
}

const load = (f: string) => JSON.parse(readFileSync(new URL(`../workflows/${f}`, import.meta.url), "utf8"));

const body = await api("POST", "/workflows", load("body.json"));
console.log(`Body created: ${base}/workflow/${body.id}`);

// Point every tool at the body and give the door an unguessable path.
const raw = JSON.stringify(load("gateway.json"))
  .replaceAll("BODY_WORKFLOW_ID", body.id)
  .replace("demo-gateway-CHANGE-ME", `gateway-${randomBytes(8).toString("hex")}`);
const gateway = await api("POST", "/workflows", JSON.parse(raw));
const path = JSON.parse(raw).nodes.find((n: { type: string }) => n.type.endsWith("mcpTrigger")).parameters.path;
console.log(`Door created: ${base}/workflow/${gateway.id}`);
console.log(`\nNext: set the Bearer credential on "MCP Server", activate the door, then:`);
console.log(`  MCP_URL=${base}/mcp/${path} MCP_TOKEN=<token> npm run demo`);
