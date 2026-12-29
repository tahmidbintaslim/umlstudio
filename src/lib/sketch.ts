// The home page's live demo: a small, dependency-free sequence diagram in the brand's hand-drawn style.
// It reads the PlantUML arrow syntax, so the same text opens unchanged in the editor.

export type Message = { from: number; to: number; text: string; dashed: boolean };
export type Sequence = { people: string[]; messages: Message[]; skipped: number | null };

const NAME = String.raw`"[^"]+"|[\p{L}\p{M}\p{N}_][\p{L}\p{M}\p{N}_ ]*?`;
const LINE = new RegExp(String.raw`^\s*(${NAME})\s*(-->|->|<--|<-)\s*(${NAME})\s*(?::\s*(.*?))?\s*$`, "u");
export const MAX_PEOPLE = 5;
export const MAX_MESSAGES = 7;

const clip = (s: string, n: number) => ([...s].length > n ? [...s].slice(0, n - 1).join("") + "…" : s);

// skipped: the first line (1-based) that is not an arrow, so the demo can point at it.
export function parseSequence(src: string): Sequence {
  const people: string[] = [];
  const messages: Message[] = [];
  let skipped: number | null = null;
  const who = (raw: string) => {
    const name = clip(raw.replace(/"/g, "").trim(), 12);
    const at = people.indexOf(name);
    return at >= 0 ? at : people.push(name) - 1;
  };
  src.split("\n").forEach((line, i) => {
    if (!line.trim() || /^\s*(@|')/.test(line)) return;
    const m = LINE.exec(line);
    if (!m) { skipped ??= i + 1; return; }
    if (messages.length === MAX_MESSAGES) return;
    const back = m[2].startsWith("<");
    const [a, b] = back ? [m[3], m[1]] : [m[1], m[3]];
    const fresh = new Set([a, b].map((n) => clip(n.replace(/"/g, "").trim(), 12)).filter((n) => !people.includes(n)));
    if (people.length + fresh.size > MAX_PEOPLE) return;
    messages.push({ from: who(a), to: who(b), text: clip(m[4] ?? "", 26), dashed: m[2].includes("--") });
  });
  return { people, messages, skipped };
}

export const HEAD = 46; // height of the name boxes
const TOP = 12, SIDE = 62, ROW = 48;

// x of each person's lifeline and y of each arrow; columns widen to fit the text between neighbours.
export function layoutSequence({ people, messages }: Sequence, rows = messages.length) {
  const gaps = people.slice(1).map((_, i) => {
    const longest = Math.max(0, ...messages.filter((m) => Math.min(m.from, m.to) === i && Math.abs(m.from - m.to) === 1).map((m) => [...m.text].length));
    return Math.max(136, longest * 9 + 40);
  });
  const xs = people.map((_, i) => SIDE + gaps.slice(0, i).reduce((a, b) => a + b, 0));
  const selfRoom = messages.some((m) => m.from === m.to && m.from === people.length - 1) ? 90 : 0;
  const ys = messages.map((_, i) => TOP + HEAD + 40 + i * ROW);
  return { xs, ys, top: TOP, width: (xs.at(-1) ?? SIDE) + SIDE + selfRoom, height: TOP + HEAD + 40 + rows * ROW - 14 };
}

// The same seed always gives the same wobble, so the server and the browser draw identical lines.
const wobble = (seed: number, amount: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return (x - Math.floor(x) - 0.5) * 2 * amount;
};
const r = (n: number) => Math.round(n * 10) / 10;

// A pen line: slightly bowed, with ends that miss their mark by a hair.
export function penLine(x1: number, y1: number, x2: number, y2: number, seed: number, amount = 1.6) {
  const w = (i: number) => wobble(seed + i, amount);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return `M${r(x1 + w(1))} ${r(y1 + w(2))}Q${r(mx + w(3) * 1.5)} ${r(my + w(4) * 1.5)} ${r(x2 + w(5))} ${r(y2 + w(6))}`;
}

export const penBox = (x: number, y: number, w: number, h: number, seed: number) =>
  penLine(x, y, x + w, y, seed) + penLine(x + w, y, x + w, y + h, seed + 10) + penLine(x + w, y + h, x, y + h, seed + 20) + penLine(x, y + h, x, y, seed + 30);

export const penHead = (x: number, y: number, dir: 1 | -1, seed: number) =>
  `M${r(x - dir * 10 + wobble(seed, 1.2))} ${r(y - 6)}L${x} ${y}L${r(x - dir * 10 + wobble(seed + 1, 1.2))} ${r(y + 6)}`;
