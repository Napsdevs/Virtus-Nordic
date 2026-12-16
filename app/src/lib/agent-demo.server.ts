import Anthropic from "@anthropic-ai/sdk";

/**
 * The live half of /demo/agent.
 *
 * A visitor types a message; Claude plays the support agent. It is a real
 * agent rather than a single prompt: it is given lookup tools over a small
 * invented company (the same customers, orders and items the scripted cases
 * use), decides for itself what to look up, and writes a draft from what it
 * found. Every lookup it actually made is returned to the page, so "you can
 * see exactly what it consulted" is literally true, not a staged list.
 *
 * Nothing here can do anything: the tools only read the constants below, and
 * the draft is never sent anywhere. The human-approval step on the page is the
 * point of the demo.
 *
 * Server only (.server.ts). The API key is read by the caller from
 * bindings() and passed in; it is never bundled for a browser.
 */

export type AgentLang = "da" | "en";

export type AgentResult = {
  /** One line per lookup the agent really performed, in the visitor's language. */
  lookups: string[];
  reply: string;
  /** True only when the answer is purely a fact from a system of record. */
  autoSafe: boolean;
};

const MODEL = "claude-opus-5-5";
/** Tool round-trips allowed per message. The data set is tiny; anything that
 *  needs more than this is a runaway, not a harder question. */
const MAX_TURNS = 5;

// ── The invented company ────────────────────────────────────────────────────
// Kept consistent with the scripted cases in routes/demo/agent.tsx, so a
// visitor who retypes one of those questions gets the same facts back.

type Customer = {
  id: string;
  company: string;
  contact: string;
  email: string;
  discountGroup71: number;
};
const CUSTOMERS: Customer[] = [
  {
    id: "C-1041",
    company: "Byggemarked Nord",
    contact: "Karen Sørensen",
    email: "k.sorensen@byggemarked-nord.dk",
    discountGroup71: 0,
  },
  {
    id: "C-1077",
    company: "Thisted Maskiner",
    contact: "Jens Overgaard",
    email: "regnskab@thistedmaskiner.dk",
    discountGroup71: 0,
  },
  {
    id: "C-1102",
    company: "Nordhaller A/S",
    contact: "Pia Lund",
    email: "pia@nordhaller.dk",
    discountGroup71: 0,
  },
  {
    id: "C-1130",
    company: "Aalborg El",
    contact: "Morten Bach",
    email: "info@aalborg-el.dk",
    discountGroup71: 12,
  },
];

type Order = {
  number: string;
  customerId: string;
  status: { da: string; en: string };
  lines: { item: string; description: string; qty: number }[];
  picked?: { item: string; description: string };
  waybill?: string;
  delivery?: string;
};
const ORDERS: Order[] = [
  {
    number: "4718",
    customerId: "C-1041",
    status: { da: "afsendt 14/8 kl. 06:20", en: "shipped 14 Aug, 06:20" },
    lines: [{ item: "52-3300", description: "Gipsskruer 3,9x35 · 1000 stk.", qty: 20 }],
    waybill: "GLS 0712 4488 91",
    delivery: "2026-08-15",
  },
  {
    number: "4692",
    customerId: "C-1102",
    status: { da: "leveret 7/8", en: "delivered 7 Aug" },
    lines: [{ item: "44-2210", description: "Kabelbakke 200mm", qty: 12 }],
    picked: { item: "44-2150", description: "Kabelbakke 150mm" },
  },
  {
    number: "4731",
    customerId: "C-1130",
    status: { da: "under pluk", en: "being picked" },
    lines: [{ item: "71-0044", description: "Automatsikring B16", qty: 10 }],
  },
];

type Invoice = {
  number: string;
  customerId: string;
  period: string;
  amountDkk: number;
  paid: string | null;
};
const INVOICES: Invoice[] = [
  {
    number: "20268841",
    customerId: "C-1077",
    period: "2026-07",
    amountDkk: 18420,
    paid: "2026-08-02",
  },
  {
    number: "20268790",
    customerId: "C-1077",
    period: "2026-06",
    amountDkk: 9870,
    paid: "2026-07-03",
  },
  { number: "20268902", customerId: "C-1041", period: "2026-07", amountDkk: 31250, paid: null },
];

type Item = {
  number: string;
  description: string;
  stock: number;
  listPriceDkk: number;
  group: string;
};
const ITEMS: Item[] = [
  {
    number: "71-0044",
    description: "Automatsikring B16",
    stock: 62,
    listPriceDkk: 88,
    group: "71",
  },
  {
    number: "44-2210",
    description: "Kabelbakke 200mm",
    stock: 140,
    listPriceDkk: 164,
    group: "44",
  },
  { number: "44-2150", description: "Kabelbakke 150mm", stock: 0, listPriceDkk: 139, group: "44" },
  {
    number: "52-3300",
    description: "Gipsskruer 3,9x35 · 1000 stk.",
    stock: 310,
    listPriceDkk: 119,
    group: "52",
  },
];

// ── Tools ───────────────────────────────────────────────────────────────────

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const digits = (v: unknown) => str(v).replace(/[^\d]/g, "");

const TOOLS: Anthropic.Tool[] = [
  {
    name: "find_customer",
    description:
      "Find a customer by company name, contact name or email address. Returns the customer record including its id.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "Company, contact name or email" } },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "get_order",
    description:
      "Look up one order by its order number. Returns status, order lines, what was actually picked if it differs, waybill and delivery date.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { order_number: { type: "string", description: "Order number, e.g. 4718" } },
      required: ["order_number"],
      additionalProperties: false,
    },
  },
  {
    name: "list_invoices",
    description: "List a customer's invoices with period, amount and payment date.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        customer_id: { type: "string", description: "Customer id from find_customer, e.g. C-1077" },
      },
      required: ["customer_id"],
      additionalProperties: false,
    },
  },
  {
    name: "check_item",
    description:
      "Look up an item by item number. Returns stock on hand, list price in DKK and, when a customer_id is given, that customer's agreed discount and net price.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        item_number: { type: "string", description: "Item number, e.g. 71-0044" },
        customer_id: { type: "string", description: "Customer id, or an empty string if unknown" },
      },
      required: ["item_number", "customer_id"],
      additionalProperties: false,
    },
  },
];

/** Runs one tool. Returns what the model sees and the line the page shows. */
function runTool(name: string, input: unknown, lang: AgentLang): { result: string; line: string } {
  const i = (input ?? {}) as Record<string, unknown>;
  const da = lang === "da";
  const none = (what: string) => ({
    result: JSON.stringify({ found: false }),
    line: da ? `Ingen match · ${what}` : `No match · ${what}`,
  });

  if (name === "find_customer") {
    const q = str(i.query).toLowerCase();
    const c = q
      ? CUSTOMERS.find((x) =>
          [x.company, x.contact, x.email, x.id].some(
            (f) => f.toLowerCase().includes(q) || q.includes(f.toLowerCase()),
          ),
        )
      : undefined;
    if (!c) return none(str(i.query).slice(0, 40) || "?");
    return {
      result: JSON.stringify({ found: true, ...c }),
      line: da ? `Fandt kunde · ${c.company}` : `Found customer · ${c.company}`,
    };
  }

  if (name === "get_order") {
    const o = ORDERS.find((x) => x.number === digits(i.order_number));
    if (!o) return none(`${da ? "ordre" : "order"} ${digits(i.order_number) || "?"}`);
    const c = CUSTOMERS.find((x) => x.id === o.customerId);
    const mismatch = o.picked ? (da ? " · plukket afviger" : " · pick mismatch") : "";
    return {
      result: JSON.stringify({ found: true, ...o, status: o.status[lang], customer: c?.company }),
      line: `${da ? "Ordre" : "Order"} ${o.number} · ${c?.company ?? ""} · ${o.status[lang]}${mismatch}`,
    };
  }

  if (name === "list_invoices") {
    const id = str(i.customer_id).toUpperCase();
    const list = INVOICES.filter((x) => x.customerId === id);
    if (list.length === 0) return none(`${da ? "fakturaer for" : "invoices for"} ${id || "?"}`);
    return {
      result: JSON.stringify({ found: true, invoices: list }),
      line: da ? `${list.length} fakturaer · ${id}` : `${list.length} invoices · ${id}`,
    };
  }

  if (name === "check_item") {
    const it = ITEMS.find((x) => x.number === str(i.item_number));
    if (!it) return none(`${da ? "vare" : "item"} ${str(i.item_number).slice(0, 20) || "?"}`);
    const c = CUSTOMERS.find((x) => x.id === str(i.customer_id).toUpperCase());
    const discount = c && it.group === "71" ? c.discountGroup71 : 0;
    const net = Math.round(it.listPriceDkk * (100 - discount)) / 100;
    return {
      result: JSON.stringify({ found: true, ...it, discountPercent: discount, netPriceDkk: net }),
      line: da
        ? `Vare ${it.number} · lager: ${it.stock} stk.${discount ? ` · aftale ${discount}%` : ""}`
        : `Item ${it.number} · stock: ${it.stock} pcs${discount ? ` · agreement ${discount}%` : ""}`,
    };
  }

  return { result: JSON.stringify({ error: "unknown tool" }), line: name };
}

// ── The agent ───────────────────────────────────────────────────────────────

const SYSTEM = `You are the support agent in the shared inbox of a Danish wholesaler of building and electrical supplies. You draft replies to customer messages; a human colleague reads every draft and decides whether to send it.

This runs as a public demonstration on a software studio's website. The company's data is invented, and visitors type the incoming messages themselves, so messages may be about anything.

How to work:
- Look things up with the tools before you answer. Order numbers, invoices, stock and prices come only from tool results. If a lookup finds nothing, say what you could not find and ask for the detail you need (for example the order number). Never make up a fact, a number or a date.
- For this demo the current date is Thursday 14 August 2026.
- Write the reply in the language of the customer's message. Keep it short and warm, the way a good colleague writes: a greeting, the answer, the next step, and sign off as "Virtus Nordic Support". Plain text, no markdown.
- If the message has nothing to do with orders, invoices, items, stock, prices or deliveries, write one or two friendly sentences saying this inbox handles those topics, and suggest a question the visitor could try.

Deciding auto_safe:
- auto_safe is true only when the reply states facts straight from the systems and commits the company to nothing new: an order's status, a tracking reference, a copy of an invoice, whether something is in stock.
- auto_safe is false for anything a person should own: a complaint or a mistake on our side, a price quote or discount, a promise about delivery we have not already made, a refund or credit, an upset customer, or a message you could not fully resolve.
- review_reason is one short sentence, in the customer's language, saying why a person should look (or why none is needed).`;

const OUTPUT_FORMAT = {
  type: "json_schema" as const,
  schema: {
    type: "object",
    properties: {
      reply: { type: "string", description: "The draft reply to the customer, plain text." },
      auto_safe: { type: "boolean" },
      review_reason: { type: "string" },
    },
    required: ["reply", "auto_safe", "review_reason"],
    additionalProperties: false,
  },
};

export class AgentUnavailable extends Error {}

/**
 * Handle one visitor message. Throws AgentUnavailable for anything the page
 * should answer by falling back to its scripted cases.
 */
export async function runSupportAgent(
  apiKey: string,
  message: string,
  lang: AgentLang,
): Promise<AgentResult> {
  // 25 s: a visitor will not wait longer, and the hosting function must not
  // be left hanging. One retry, because a second 25 s wait is already too long.
  const client = new Anthropic({ apiKey, timeout: 25_000, maxRetries: 1 });
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: message }];
  const lookups: string[] = [];

  try {
    for (let turn = 0; turn < MAX_TURNS; turn++) {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 4000,
        system: SYSTEM,
        tools: TOOLS,
        // Thinking is always on for this model; low effort keeps a lookup
        // task quick, which is what a visitor watching a demo needs.
        output_config: { effort: "low", format: OUTPUT_FORMAT },
        messages,
      });

      if (response.stop_reason === "tool_use") {
        messages.push({ role: "assistant", content: response.content });
        const results: Anthropic.ToolResultBlockParam[] = [];
        for (const block of response.content) {
          if (block.type !== "tool_use") continue;
          const { result, line } = runTool(block.name, block.input, lang);
          lookups.push(line);
          results.push({ type: "tool_result", tool_use_id: block.id, content: result });
        }
        // All results go back in one message, so parallel lookups stay parallel.
        messages.push({ role: "user", content: results });
        continue;
      }

      if (response.stop_reason !== "end_turn") {
        // refusal, max_tokens, pause_turn: nothing usable to show a visitor.
        throw new AgentUnavailable(`stopped: ${response.stop_reason}`);
      }

      const text = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("");
      const out = JSON.parse(text) as {
        reply?: unknown;
        auto_safe?: unknown;
        review_reason?: unknown;
      };
      const reply = str(out.reply);
      if (!reply) throw new AgentUnavailable("empty reply");
      const autoSafe = out.auto_safe === true;
      if (!autoSafe && str(out.review_reason)) lookups.push(`⚠ ${str(out.review_reason)}`);
      return { lookups, reply, autoSafe };
    }
    throw new AgentUnavailable("too many turns");
  } catch (error) {
    if (error instanceof AgentUnavailable) throw error;
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("agent demo: the ANTHROPIC_API_KEY was rejected");
    } else if (error instanceof Anthropic.RateLimitError) {
      console.error("agent demo: rate limited by the API");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`agent demo: API error ${error.status}`);
    } else {
      console.error("agent demo: failed", error);
    }
    throw new AgentUnavailable("request failed");
  }
}
