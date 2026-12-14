# n8n MCP Gateway

**A safe door between AI agents and company data, built with n8n.**

AI agents (Claude, ChatGPT, custom bots) are useful only when they can reach real data.
Giving them a database password or a generic "call any URL" tool is the fast way, and the risky one.
This repo shows the pattern I use instead: an **MCP server built in n8n** that exposes a few small,
validated tools. The agent sees the tools. It never sees the credentials, and it can't do anything
the tools don't allow.

> I run this pattern in production for my own agent workspace (project tracking, meeting notes)
> and use it as the base for small-company integrations. This repo is a clean demo with fictional data.

```mermaid
flowchart LR
    A["AI agent<br/>(Claude, ChatGPT, bot)"] -- "MCP over HTTPS<br/>Bearer or OAuth2" --> D
    subgraph n8n
      D["Door workflow<br/>MCP Server Trigger<br/>5 tools, nothing else"] -- "op + fields" --> B
      B["Body workflow<br/>validate → read / write → respond"]
    end
    B -- "n8n credentials<br/>(never shown to the agent)" --> S[("Company system<br/>ERP · DB · Sheets")]
    B -. "drafts only" .-> H["Person approves<br/>emails, payments"]
```

## What the agent can do

| Tool | Kind | What it does |
|---|---|---|
| `find_customer` | read | Search customers. Email comes back masked (`p***@bluefern.example`). |
| `get_order` | read | Status of one order. |
| `list_overdue_invoices` | read | Open invoices past due, most overdue first. |
| `create_task` | write | Follow-up task for the team. Supports `dry_run`. |
| `draft_email` | write | Saves an email **draft**. It is not sent: a person approves it. Supports `dry_run`. |

What it **can't** do: send anything, delete anything, run free SQL, call a free URL, or call a tool that is not on the list.

## The rules behind it

1. **Small tools, one action each.** Reads and writes are separate tools and separate code paths.
2. **No generic tools.** No "run SQL", no "fetch URL". Each tool is a question the business already asks.
3. **Validate everything again in the body.** The tool list limits *what* the agent calls; the body still checks the operation against a closed list, required fields, formats (`O-1001`, `C-002`) and length limits. Model-generated input is untrusted input.
4. **Return only what the agent needs.** Masked contact data, no internal fields.
5. **Writes can be previewed.** `dry_run=true` returns what would change and saves nothing.
6. **Nothing leaves the company without a person.** Emails, WhatsApp messages and payments are drafts that a human approves.
7. **No delete.**
8. **Secrets stay in n8n.** The agent holds one token for the door. The ERP or database credentials live in n8n's encrypted credential store.
9. **Every call is logged.** Each tool call is an n8n execution with its input and output: a free audit trail.
10. **One n8n instance per company.** Data from two clients never shares a server.

## How it is built

Two workflows (in [`workflows/`](workflows/)):

- **Door** (`gateway.json`): an *MCP Server Trigger* plus one *Call n8n Workflow Tool* node per tool. Each tool node sends a fixed `op` and the fields the model fills with `$fromAI(...)`. Optional fields have defaults, so the model can leave them out.
- **Body** (`body.json`): *Execute Workflow Trigger* → **Validate input** → **Valid?** → **Data source** → **Read or write?** → **Read tools** / **Write tools** → **Respond**. Invalid calls go to **Reject**, which tells the agent what to fix.

The **Data source** node holds fictional demo data. Replace it with your real system (HTTP Request to an ERP, Postgres, Google Sheets...) and keep the same output shape. The demo write store uses workflow static data; swap it for a table or a Git repo.

Why split door and body: the door is the public contract (what the agent sees), the body is the logic. You can test the body by itself with a webhook, change the data source without touching the contract, and expose the same body through two doors (OAuth for claude.ai, Bearer for bots and CLIs).

## Try it

Requirements: n8n 1.x or 2.x with the MCP Server Trigger, Node.js 20+.

```bash
npm install

# 1. Import both workflows and link them (uses the n8n public API)
N8N_URL=https://your-n8n.example.com N8N_API_KEY=... npm run deploy

# 2. In n8n: open "MCP gateway – door", create a Bearer credential on the
#    MCP Server node, and activate both workflows.

# 3. Run the scripted demo and the safety tests
MCP_URL=https://your-n8n.example.com/mcp/<path> MCP_TOKEN=<token> npm run demo
MCP_URL=https://your-n8n.example.com/mcp/<path> MCP_TOKEN=<token> npm test
```

To connect Claude: add the MCP URL as a custom connector (use n8n OAuth2 on the trigger for claude.ai, Bearer for Claude Code or scripts).

### Test results

`npm test` ([`src/smoke-test.ts`](src/smoke-test.ts)) checks the rules against a live gateway:

```
✔ exposes exactly the 5 allowed tools
✔ read tool returns data
✔ contact data is masked
✔ bad format is rejected
✔ missing field is rejected
✔ dry run saves nothing
✔ email is a draft, never sent
✔ unknown customer is rejected on write
✔ tools outside the list do not exist

9/9 passed
```

### Demo output (excerpt)

```
▶ 6. Bad input is rejected with a clear reason
  Error: "order_id" must look like O-1001.

▶ 7. There is no tool to send, delete or run free SQL
  Rejected by the gateway: MCP error -32603: Tool not found
```

A 2-minute walk-through script is in [`docs/demo-video.md`](docs/demo-video.md).

## Repo layout

```
workflows/
  gateway.json      door: MCP Server Trigger + 5 tool nodes
  body.json         body: validation, data source, read/write split, response
src/
  client.ts         MCP client helper (Streamable HTTP, SSE fallback)
  demo.ts           scripted walk-through
  smoke-test.ts     safety tests against a live gateway
scripts/
  deploy.ts         imports both workflows through the n8n API and links them
```

## Adapting it

- **New tool:** add an `op` to the closed list and its required fields in *Validate input*, handle it in *Read tools* or *Write tools*, and add one tool node on the door with a clear description.
- **Real data:** replace *Data source (demo)*. Keep reads narrow (filter in the query, not in the agent).
- **Approvals:** send drafts to Telegram, Slack or email with approve / reject buttons. The approval flow, not the agent, does the real send.

## License

MIT
