// Still figures for the home page's cards, drawn with the same pen as the live demo.
import { penBox, penHead, penLine } from "@/lib/sketch";

const STEPS = [
  { x: 10, y: 52, w: 92, label: "Idea", fill: "#FFEC99" },
  { x: 154, y: 14, w: 92, label: "Sketch", fill: "#A5D8FF" },
  { x: 298, y: 52, w: 92, label: "Share", fill: "#B2F2BB" },
];

export function SketchedFlow() {
  return (
    <svg viewBox="0 0 400 140" className="w-full max-w-md" role="img" aria-label="Hand-drawn boxes: idea, sketch, share">
      {STEPS.map((s, i) => (
        <g key={s.label}>
          <rect x={s.x + 2} y={s.y + 3} width={s.w - 3} height={45} fill={s.fill} />
          <path d={penBox(s.x, s.y, s.w, 48, i * 60 + 4)} pathLength={1} className="pen" />
          <text x={s.x + s.w / 2} y={s.y + 32} textAnchor="middle" fontSize={25} fill="#1E1E1E">{s.label}</text>
        </g>
      ))}
      <path d={penLine(106, 68, 150, 44, 11)} pathLength={1} className="pen" />
      <path d={penLine(250, 44, 294, 68, 17)} pathLength={1} className="pen" />
      <path d="M140 42L150 44L146 53M289 58L294 68L283 69" className="pen" style={{ strokeDasharray: "none", animation: "none" }} />
      <path d={penLine(300, 116, 388, 114, 23)} pathLength={1} className="pen" strokeOpacity={0.5} />
    </svg>
  );
}

const TABLES = [
  { x: 14, y: 16, name: "Customer", rows: ["id", "email"] },
  { x: 236, y: 60, name: "Order", rows: ["id", "total"] },
];

function Tables({ pen }: { pen: boolean }) {
  return (
    <svg viewBox="0 0 370 176" className="block h-full w-full" aria-hidden>
      {TABLES.map((t, i) => (
        <g key={t.name}>
          {pen ? (
            <path d={penBox(t.x, t.y, 120, 96, i * 70 + 3) + penLine(t.x, t.y + 32, t.x + 120, t.y + 32, i * 7 + 51)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
          ) : (
            <>
              <rect x={t.x} y={t.y} width={120} height={96} rx={6} fill="#fff" stroke="#5f62f0" strokeWidth={1.5} />
              <path d={`M${t.x} ${t.y + 32}v-26a6 6 0 0 1 6-6h108a6 6 0 0 1 6 6v26z`} fill="#5f62f0" />
            </>
          )}
          <text x={t.x + 60} y={t.y + 22} textAnchor="middle" fontSize={pen ? 22 : 15} fontWeight={pen ? 700 : 600} fill={pen ? "currentColor" : "#fff"}>{t.name}</text>
          {t.rows.map((r, j) => (
            <text key={r} x={t.x + 14} y={t.y + 55 + j * 24} fontSize={pen ? 20 : 14} fill={pen ? "currentColor" : "#18181b"}>{r}</text>
          ))}
        </g>
      ))}
      {pen ? (
        <path d={penLine(136, 74, 232, 104, 31, 3) + penHead(234, 105, 1, 5)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      ) : (
        <path d="M134 68H185V108H232M225 103L233 108L225 113" fill="none" stroke="#18181b" strokeWidth={1.5} />
      )}
    </svg>
  );
}

// The paper sketch lies over the clean diagram and is wiped away while scrolling. Without motion: half and half.
export function PhotoScan() {
  return (
    <div className="relative h-full min-h-48 bg-white text-zinc-900" role="img" aria-label="A pencil sketch of two tables next to the same diagram redrawn cleanly">
      <div className="absolute inset-0 p-3"><Tables pen={false} /></div>
      <div className="scan absolute inset-0 bg-[#FFF8E7] p-3 font-hand text-[#1E1E1E] [clip-path:inset(0_50%_0_0)]"><Tables pen /></div>
      <div className="scan-line absolute inset-y-0 left-1/2 w-0.5 bg-[#5f62f0]" />
    </div>
  );
}
