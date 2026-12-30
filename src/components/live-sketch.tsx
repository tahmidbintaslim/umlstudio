"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { shareHash } from "@/lib/share";
import { HEAD, layoutSequence, parseSequence, penBox, penHead, penLine, type Sequence } from "@/lib/sketch";

const SAMPLES = [
  { name: "Order", text: "Ana -> Shop: order noodles\nShop -> Bank: charge card\nBank --> Shop: paid", next: "Shop --> Ana: on its way" },
  { name: "Login", text: "User -> App: email + password\nApp -> Auth: check\nAuth --> App: token", next: "App --> User: welcome back" },
  { name: "Deploy", text: "Dev -> GitHub: push\nGitHub -> CI: run tests\nCI --> GitHub: all green", next: "GitHub -> Live: ship it" },
];
const FILLS = ["#FFEC99", "#D0BFFF", "#A5D8FF", "#B2F2BB", "#FFD8A8"];
const ROWS = 5; // room kept for this many arrows, so typing a line never moves the page

// The first drawing is staggered; lines added later draw at once.
export function SketchDrawing({ seq, rows, stagger = true }: { seq: Sequence; rows?: number; stagger?: boolean }) {
  const { xs, ys, top, width, height } = layoutSequence(seq, rows ? Math.max(rows, seq.messages.length) : undefined);
  const mid = top + HEAD / 2 + 7;
  const wait = (ms: number) => ({ animationDelay: `${stagger ? ms : 0}ms` });
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" role="img"
      aria-label={`Sequence diagram: ${seq.messages.map((m) => `${seq.people[m.from]} to ${seq.people[m.to]}${m.text ? `, ${m.text}` : ""}`).join("; ")}`}>
      {seq.people.map((name, i) => (
        <g key={name}>
          <path d={penLine(xs[i], top + HEAD, xs[i], height - 6, i * 40 + 5)} pathLength={1} className="pen" strokeWidth={1.5} strokeOpacity={0.4} style={wait(i * 130 + 260)} />
          <rect x={xs[i] - 48} y={top + 3} width={98} height={HEAD - 3} rx={2} fill={FILLS[i % FILLS.length]} className="ink-in" style={wait(i * 130)} />
          <path d={penBox(xs[i] - 50, top, 100, HEAD, i * 50 + 2)} pathLength={1} className="pen" style={wait(i * 130)} />
          <text x={xs[i]} y={mid} textAnchor="middle" fontSize={[...name].length > 9 ? 19 : 23} fill="#1E1E1E" className="ink-in" style={wait(i * 130 + 120)}>{name}</text>
        </g>
      ))}
      {seq.messages.map((m, i) => {
        const y = ys[i], x1 = xs[m.from], x2 = xs[m.to], dir = x2 >= x1 ? 1 : -1, at = 620 + i * 340;
        const self = m.from === m.to;
        const d = self ? `M${x1} ${y - 8}C${x1 + 52} ${y - 12} ${x1 + 52} ${y + 16} ${x1 + 6} ${y + 12}` : penLine(x1, y, x2 - dir * 3, y, i * 70 + 9);
        // Keyed by shape, not wording: editing a label must not redraw its arrow.
        return (
          <g key={`${i}-${m.from}-${m.to}-${m.dashed}`}>
            {m.dashed ? (
              <path d={d} className="pen-dash" strokeDasharray="7 6" style={wait(at)} />
            ) : (
              <path d={d} pathLength={1} className="pen" style={wait(at)} />
            )}
            <path d={self ? penHead(x1 + 4, y + 12, -1, i) : penHead(x2 - dir * 2, y, dir as 1 | -1, i * 9)} className="ink-in stroke-ink" fill="none" strokeWidth={2.2} strokeLinecap="round" style={wait(at + 220)} />
            <text x={self ? x1 + 48 : (x1 + x2) / 2} y={self ? y + 8 : y - 9} textAnchor={self ? "start" : "middle"} fontSize={20} className="ink-in fill-ink" style={wait(at + 120)}>{m.text}</text>
          </g>
        );
      })}
    </svg>
  );
}

// The first thing a visitor can do: change a line, watch the drawing follow, then take it to the editor.
export function LiveSketch() {
  const [sample, setSample] = useState(0);
  const [text, setText] = useState(SAMPLES[0].text);
  const [first, setFirst] = useState(true);
  const touched = useRef(false);
  const seq = useMemo(() => parseSequence(text), [text]);

  // Once, after the first drawing: type one more line, to show that text becomes a diagram.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const line = `\n${SAMPLES[0].next}`;
    let n = 0, timer: ReturnType<typeof setTimeout>;
    const type = () => {
      if (touched.current) return;
      setFirst(false);
      n += 1;
      setText(SAMPLES[0].text + line.slice(0, n));
      if (n < line.length) timer = setTimeout(type, 45);
    };
    timer = setTimeout(type, 2400);
    return () => clearTimeout(timer);
  }, []);

  const pick = (i: number) => {
    touched.current = true;
    setSample(i); setFirst(true);
    setText(`${SAMPLES[i].text}\n${SAMPLES[i].next}`);
  };
  const href = `/app#${shareHash(`@startuml\n${text.trim()}\n@enduml`, SAMPLES[sample].name)}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-bg text-left shadow-2xl shadow-black/10 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col border-b border-line md:border-b-0 md:border-r">
        <div className="flex items-center gap-1 border-b border-line p-2" role="group" aria-label="Examples">
          {SAMPLES.map((s, i) => (
            <button key={s.name} type="button" aria-pressed={sample === i} onClick={() => pick(i)}
              className={`h-9 rounded-md px-3 text-sm ${sample === i ? "bg-muted font-medium" : "text-fg/70 hover:text-fg"}`}>{s.name}</button>
          ))}
        </div>
        <label htmlFor="live-sketch" className="flex items-baseline justify-between gap-3 px-4 pt-4 text-sm text-fg/70">
          <span className="font-hand text-2xl leading-none text-accent">Change a line</span>
          {seq.skipped && <span role="status">Line {seq.skipped}: write A -&gt; B: text</span>}
        </label>
        <textarea id="live-sketch" value={text} rows={6} spellCheck={false} autoCapitalize="off" autoCorrect="off" maxLength={600}
          onFocus={() => { touched.current = true; }}
          onChange={(e) => { touched.current = true; setFirst(false); setText(e.target.value); }}
          className="w-full flex-1 resize-none bg-transparent px-4 py-3 font-mono text-base leading-7 outline-none focus-visible:bg-muted/50 md:text-sm md:leading-7" />
        <Link href={href} prefetch={false} className="m-2 flex h-11 items-center justify-center gap-2 rounded-lg border border-line text-sm font-medium hover:bg-muted">
          Open this in the editor <ArrowRight size={16} />
        </Link>
      </div>
      <div className="paper grid h-[290px] place-items-center p-3 font-hand font-bold sm:h-[380px] sm:p-6">
        {seq.messages.length ? <SketchDrawing key={sample} seq={seq} rows={ROWS} stagger={first} /> : <p className="text-2xl">Type A -&gt; B: hello</p>}
      </div>
    </div>
  );
}
