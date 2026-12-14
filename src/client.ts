// Small helper: connect to the n8n MCP gateway as an MCP client.
// MCP_URL   = https://<your-n8n>/mcp/<path>
// MCP_TOKEN = the Bearer token set in the gateway's credential (optional if auth is off)
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

export async function connect(): Promise<Client> {
  const url = process.env.MCP_URL;
  if (!url) throw new Error("Set MCP_URL, for example https://n8n.example.com/mcp/my-gateway");
  const headers: Record<string, string> = {};
  if (process.env.MCP_TOKEN) headers.Authorization = `Bearer ${process.env.MCP_TOKEN}`;

  const client = new Client({ name: "gateway-demo-client", version: "1.0.0" });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers } }));
  } catch {
    // Older n8n versions only speak SSE.
    const sse = new Client({ name: "gateway-demo-client", version: "1.0.0" });
    await sse.connect(new SSEClientTransport(new URL(url.replace(/\/?$/, "/sse")), { requestInit: { headers } }));
    return sse;
  }
  return client;
}

/** Call one tool and return its text answer. */
export async function call(client: Client, name: string, args: Record<string, unknown>): Promise<string> {
  const res = await client.callTool({ name, arguments: args });
  const parts = (res.content as Array<{ type: string; text?: string }>) ?? [];
  const text = parts.filter((p) => p.type === "text").map((p) => p.text).join("\n");
  // n8n returns the body's last node output as JSON text: { ok, op, response }.
  try {
    const parsed = JSON.parse(text);
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    return typeof first?.response === "string" ? first.response : text;
  } catch {
    return text;
  }
}
