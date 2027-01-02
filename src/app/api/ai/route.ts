import { auth } from "@clerk/nextjs/server";
import { generateText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createHmac } from "node:crypto";
import { sql } from "@/lib/db";
import { renderUrl } from "@/lib/plantuml";
import { dropIgnoredSkinparams } from "@/lib/style";

// Gemini (free API tier) when GEMINI_API_KEY is set, then the AI Gateway model as fallback
// (gpt-5-mini: on the gateway free tier, reads images). Override with GEMINI_MODEL / AI_MODEL.
// flash-lite: in testing every output rendered, text answers came back in ~1 s, and it stayed
// available while the full flash models returned "high demand" on the free tier.
// Cloudflare AI Gateway (opt-in): with CF_AIG_BASE (https://gateway.ai.cloudflare.com/v1/<account>/<gateway>)
// and CF_AIG_TOKEN both set, Gemini calls go through the gateway for logs, caching and rate limits.
// The Gemini key stays this app's own. Unset: calls go straight to Google as before.
const CF_AIG_BASE = process.env.CF_AIG_BASE?.trim().replace(/\/+$/, "");
const CF_AIG_TOKEN = process.env.CF_AIG_TOKEN?.trim();
const geminiViaGateway =
  CF_AIG_BASE?.startsWith("https://") && CF_AIG_TOKEN
    ? { baseURL: `${CF_AIG_BASE}/google-ai-studio/v1beta`, headers: { "cf-aig-authorization": `Bearer ${CF_AIG_TOKEN}` } }
    : {};
const gemini = process.env.GEMINI_API_KEY
  ? createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY, ...geminiViaGateway })
  : null;
const MODELS = [
  ...(gemini ? [gemini(process.env.GEMINI_MODEL || "gemini-3.5-flash-lite")] : []),
  process.env.AI_MODEL || "openai/gpt-5-mini",
];
const DAILY_LIMIT = 25; // per user, rolling 24h — caps the AI bill
// Without an account: a few tries per visitor and a ceiling for all of them, on Gemini's free tier only.
const GUEST_LIMIT = 3;
const GUEST_TOTAL = 150;
const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_AI_SOURCE = 100_000; // chars of diagram code sent to the model
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

const SYSTEM = `You are an expert at technical diagrams: UML (sequence, class, activity, use case, state, component, deployment), ER/database schemas, system architecture, flowcharts, mind maps, Gantt charts.
You write diagram source code. Rules:
- Output ONLY the diagram source. No prose, no explanations, no markdown code fences.
- PlantUML: start with @startuml (or @startmindmap/@startgantt/@startjson etc.) and end with the matching @end tag. Use only syntax the official PlantUML server renders.
- Mermaid: start with the diagram keyword (flowchart, sequenceDiagram, classDiagram, erDiagram, stateDiagram-v2, gantt, mindmap, ...). Quote labels containing special characters.
- Mermaid is not PlantUML: in sequenceDiagram write "participant AuthService as Auth Service" (id first, then the display name, no quotes), never "participant "Auth Service" as AuthService"; use "->>" / "-->>" arrows; no "@startuml", "skin", "skinparam" or "#color" suffixes.
- Graphviz DOT: start with "digraph Name {" or "graph Name {" and quote labels with spaces. Keep a surrounding @startdot/@enddot if the source has one.
- D2: the first line must be the comment "# d2". Use D2 syntax (a -> b: label, containers with {}, shape: sql_table/cylinder/person).
- BPMN 2.0 XML: a complete <bpmn:definitions> document including the bpmndi:BPMNDiagram section with shape bounds and edge waypoints, so it can be drawn.
- Prefer clear names, logical grouping and a readable layout. Keep it as detailed as the input implies, never invent large unrelated parts.
- When given an image (whiteboard photo, screenshot, hand sketch, existing diagram), faithfully reproduce its structure, labels and relationships.
- When given source material (SQL schema, OpenAPI spec, source code), derive the diagram from it: tables/keys/relations, endpoints/flows, classes/fields/methods/relations.`;

// Review mode answers in prose, so it gets its own instructions instead of the code-only rules.
const REVIEW_SYSTEM = `You review technical diagrams like a strict but friendly teacher of software engineering.
Reply in plain text: up to 8 short bullet points starting with "- ", most important first. Each names one concrete problem and its fix.
Look for: wrong UML notation (association vs aggregation vs composition, inheritance vs realization arrows, missing multiplicities, wrong message arrows), missing or redundant elements, unclear names, ER keys and cardinalities, readability and layout.
If the diagram is good, say so in one bullet and suggest at most two improvements. No code, no headings, no preamble.`;

// One-way code for a visitor without an account. It changes every day and the IP address is never stored.
// The last x-forwarded-for entry can't be faked by the client; Vercel sets x-real-ip itself.
function guestId(req: Request): string | null {
  const salt = process.env.ANALYTICS_SALT || process.env.CLERK_SECRET_KEY;
  const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (!salt || !ip) return null;
  // One home or phone gets a whole IPv6 /64, so count that as one visitor.
  const net = ip.includes(":") && !ip.includes(".") ? ip.split(":").slice(0, 4).join(":") : ip;
  return "guest:" + createHmac("sha256", salt).update(`ai ${new Date().toISOString().slice(0, 10)} ${net}`).digest("hex").slice(0, 32);
}

type Body = { mode?: string; lang?: string; prompt?: string; source?: string; error?: string; image?: string };

export async function POST(req: Request) {
  const { userId } = await auth();
  const guest = !userId;
  const who = userId ?? (sql && gemini ? guestId(req) : null);
  if (!who) return Response.json({ error: "Sign in to use AI", signIn: true }, { status: 401 });

  const b: Body | null = await req.json().catch(() => null);
  const mode = b?.mode;
  const lang = ({ mermaid: "Mermaid", graphviz: "Graphviz DOT", d2: "D2", bpmn: "BPMN 2.0 XML" } as Record<string, string>)[b?.lang ?? ""] ?? "PlantUML";
  const prompt = typeof b?.prompt === "string" ? b.prompt.trim().slice(0, 30_000) : "";
  const source = typeof b?.source === "string" ? b.source : "";
  if (!mode || !["create", "edit", "fix", "review"].includes(mode) || source.length > MAX_AI_SOURCE)
    return Response.json({ error: "Invalid request" }, { status: 400 });

  // Image arrives as a data URL from the browser; validate type and size before forwarding.
  let image: { data: string; mediaType: string } | undefined;
  if (b?.image) {
    const m = /^data:(image\/[a-z+]+);base64,([A-Za-z0-9+/=]+)$/.exec(b.image);
    if (!m || !IMAGE_TYPES.includes(m[1]) || (m[2].length * 3) / 4 > MAX_IMAGE)
      return Response.json({ error: "Image must be PNG, JPEG, WebP or GIF under 5 MB" }, { status: 400 });
    image = { mediaType: m[1], data: m[2] };
  }
  if (mode === "create" && !prompt && !image) return Response.json({ error: "Describe the diagram or attach an image" }, { status: 400 });
  if (mode !== "create" && !source.trim()) return Response.json({ error: "Nothing to edit yet" }, { status: 400 });

  // shortcut: without DATABASE_URL (self-hosting) there's no limit; add one before exposing such a deploy publicly.
  // The use is recorded before the model runs, so parallel requests can't slip past the limit; it is removed if nothing came back.
  let useId: string | null = null;
  const release = async () => { if (sql && useId) await sql`delete from ai_usage where id = ${useId}`; };
  if (sql) {
    [{ id: useId }] = await sql`insert into ai_usage (user_id, mode) values (${who}, ${mode}) returning id`;
    const [{ own, guests }] = await sql`select
        count(*) filter (where user_id = ${who})::int as own,
        count(*) filter (where user_id like 'guest:%')::int as guests
      from ai_usage where created_at > now() - interval '24 hours'`;
    const limit = guest ? GUEST_LIMIT : DAILY_LIMIT;
    if (own > limit || (guest && guests > GUEST_TOTAL)) {
      await release();
      return Response.json(guest
        ? { error: own > limit ? `You used today's ${GUEST_LIMIT} free tries. Sign in for ${DAILY_LIMIT} a day.` : "Free tries are used up for today. Sign in to keep using AI.", signIn: true }
        : { error: `Daily AI limit reached (${DAILY_LIMIT}). Try again tomorrow.` }, { status: 429 });
    }
  }

  const task =
    mode === "create" ? `Create a ${lang} diagram.${prompt ? `\n\nRequest:\n${prompt}` : ""}${image ? "\n\nUse the attached image as the source." : ""}`
    : mode === "review" ? `Review this ${lang} diagram.${prompt ? `\n\nContext from the author:\n${prompt}` : ""}\n\nSource:\n${source}`
    : mode === "edit" ? `Modify this ${lang} diagram as requested and return the full updated source.\n\nRequest:\n${prompt || "Improve it."}\n\nCurrent source:\n${source}`
    : `This ${lang} diagram fails to render. Fix it with minimal changes and return the full corrected source.${b?.error ? `\n\nRenderer error:\n${String(b.error).slice(0, 1000)}` : ""}\n\nSource:\n${source}`;

  // Try each model in order; a rate limit or outage on one falls through to the next.
  for (const model of guest ? MODELS.slice(0, 1) : MODELS) {
    try {
      const { text } = await generateText({
        model,
        system: mode === "review" ? REVIEW_SYSTEM : SYSTEM,
        maxOutputTokens: 8000,
        maxRetries: 1, // fail over to the next model fast instead of retrying a busy one
        // Gemini "thinks" by default; low keeps answers fast and leaves the token budget for the diagram.
        providerOptions: { google: { thinkingConfig: { thinkingLevel: "low" } } },
        messages: [{
          role: "user",
          content: image ? [{ type: "file", mediaType: image.mediaType, data: image.data }, { type: "text", text: task }] : task,
        }],
      });
      if (!text.trim()) throw new Error("empty response");
      if (mode === "review") return Response.json({ code: text.trim() });
      const code = stripFences(text);
      return Response.json({ code: lang === "PlantUML" ? await withoutIgnoredSkinparams(code) : code });
    } catch (e) {
      console.error(`AI generation failed (${typeof model === "string" ? model : model.modelId})`, e);
    }
  }
  await release();
  return Response.json({ error: "AI is unavailable right now. Please try again." }, { status: 502 });
}

// Models add skinparams PlantUML has dropped, and the server then draws a warning box above the diagram.
// The render names them, so they are removed by what it says. A slow or failed render leaves the code as it is.
async function withoutIgnoredSkinparams(code: string): Promise<string> {
  if (!/^\s*skinparam\s/im.test(code)) return code;
  try {
    const res = await fetch(renderUrl(code, "svg"), { signal: AbortSignal.timeout(4000) });
    return dropIgnoredSkinparams(code, await res.text());
  } catch {
    return code;
  }
}

// Models sometimes wrap code in ``` fences despite instructions.
const stripFences = (t: string) => t.trim().replace(/^```[\w-]*\n([\s\S]*?)\n?```$/, "$1").trim();
