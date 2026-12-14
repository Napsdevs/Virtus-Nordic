import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../lib/bindings.server";
import { AgentUnavailable, runSupportAgent } from "../../lib/agent-demo.server";

/**
 * /api/agent — the live side of /demo/agent.
 *
 * GET  -> { live }   whether a key is configured. The page asks once and only
 *                    offers "write your own message" when the answer is yes.
 * POST -> one visitor message in, the agent's lookups and draft out.
 *
 * The key lives in the ANTHROPIC_API_KEY environment variable on the host. It
 * is read here, per request, and is never sent to a browser. With no key the
 * page keeps its scripted cases and this endpoint answers 503.
 *
 * Every message costs money, on a public page, so three limits apply before
 * the model is called: message length, a per-visitor rate, and a total per
 * day. The counters are in memory, so they are per server instance and reset
 * on a cold start: they blunt a casual loop, they are not a guarantee. The
 * real ceiling is a spend limit set on the key itself.
 */

const MAX_CHARS = 600;
const PER_VISITOR = 6; // messages
const WINDOW_MS = 10 * 60 * 1000; // per ten minutes
const PER_DAY = 300; // messages, all visitors

const hits = new Map<string, number[]>();
let day = "";
let dayCount = 0;

function allow(visitor: string): boolean {
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    dayCount = 0;
    hits.clear();
  }
  if (dayCount >= PER_DAY) return false;
  const recent = (hits.get(visitor) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_VISITOR) return false;
  recent.push(now);
  hits.set(visitor, recent);
  dayCount += 1;
  return true;
}

export const Route = createFileRoute("/api/agent")({
  server: {
    handlers: {
      GET: async () =>
        Response.json(
          { live: Boolean(bindings().ANTHROPIC_API_KEY) },
          { headers: { "Cache-Control": "no-store" } },
        ),

      POST: async ({ request }) => {
        const key = bindings().ANTHROPIC_API_KEY;
        if (!key) return Response.json({ ok: false, code: "not_configured" }, { status: 503 });

        let raw: { message?: unknown; lang?: unknown };
        try {
          raw = (await request.json()) as typeof raw;
        } catch {
          return Response.json({ ok: false, code: "bad_json" }, { status: 400 });
        }
        const message = typeof raw.message === "string" ? raw.message.trim() : "";
        if (!message || message.length > MAX_CHARS) {
          return Response.json({ ok: false, code: "invalid_message" }, { status: 400 });
        }
        const lang = raw.lang === "en" ? "en" : "da";

        const visitor =
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          request.headers.get("cf-connecting-ip") ||
          "unknown";
        if (!allow(visitor)) {
          return Response.json({ ok: false, code: "rate_limited" }, { status: 429 });
        }

        try {
          const result = await runSupportAgent(key, message, lang);
          return Response.json({ ok: true, ...result });
        } catch (error) {
          if (!(error instanceof AgentUnavailable)) console.error(error);
          return Response.json({ ok: false, code: "unavailable" }, { status: 502 });
        }
      },
    },
  },
});
