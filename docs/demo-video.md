# Demo video script (about 2 minutes)

Screen: split view. Left, the n8n canvas. Right, a terminal.

| Time | Screen | Say (short) |
|---|---|---|
| 0:00 | README diagram | "Agents need data. A database password is the risky way. This is a safe door, built in n8n." |
| 0:15 | n8n: door workflow | "The agent sees only these five tools. One tool, one action. No send, no delete, no free SQL." |
| 0:30 | n8n: body workflow | "All logic is here. Validate, then read or write, then respond. Credentials stay in n8n." |
| 0:45 | Terminal: `npm run demo`, steps 1–3 | "Reads: overdue invoices, then the customer. The email comes back masked." |
| 1:05 | Steps 4–5 | "Writes: first a dry run, nothing saved. Then a real write: only a draft. A person approves it." |
| 1:25 | Steps 6–7 | "Bad input gets a clear error. A tool that is not on the list does not exist." |
| 1:40 | n8n: Executions list | "Every call is an execution: input, output, time. That is the audit log." |
| 1:50 | `npm test` 9/9 | "And the rules are tested against the live gateway." |

Tips: record at 1080p, terminal font 16+, hide the n8n URL and the token (use a throwaway token).
