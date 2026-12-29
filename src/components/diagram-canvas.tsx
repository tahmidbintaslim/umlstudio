"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { IconBtn } from "./menu";

// Where a label was clicked: fx/fy are 0..1 fractions of the picture, x/y are screen pixels.
export type Pick = { fx: number; fy: number; x: number; y: number; rename: boolean };

const clamp = (z: number) => Math.min(8, Math.max(0.1, z));

// Pan and zoom surface for a rendered diagram: drag to pan, Ctrl/⌘+wheel or pinch to zoom at the pointer.
// fitKey: a new value (another diagram, another layout) fits the picture to the view again.
export function DiagramCanvas({ url, alt, fitKey, faded, onPick, children }: {
  url?: string; alt: string; fitKey: string; faded?: boolean; onPick?: (p: Pick) => void; children?: React.ReactNode;
}) {
  const view = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const fittedFor = useRef<string | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [natural, setNatural] = useState({ w: 0, h: 0 });

  const fit = useCallback((max: number) => {
    const v = view.current, i = img.current;
    if (v && i?.naturalWidth) setZoom(clamp(Math.min(max, (v.clientWidth - 48) / i.naturalWidth, (v.clientHeight - 128) / i.naturalHeight)));
  }, []);

  // Keep the point under the cursor in place while the picture grows or shrinks around it.
  const zoomAt = useCallback((factor: number, x?: number, y?: number) => {
    const v = view.current, i = img.current;
    if (!v || !i) return;
    const box = v.getBoundingClientRect();
    const cx = x ?? box.left + box.width / 2, cy = y ?? box.top + box.height / 2;
    const a = i.getBoundingClientRect();
    flushSync(() => setZoom((z) => clamp(z * factor)));
    const b = i.getBoundingClientRect();
    v.scrollLeft += b.left + ((cx - a.left) / a.width) * b.width - cx;
    v.scrollTop += b.top + ((cy - a.top) / a.height) * b.height - cy;
  }, []);

  // Native listeners: React's wheel and touch handlers are passive and can't stop the browser zooming the page.
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    let span = 0;
    const gap = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const wheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      zoomAt(Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) / 200), e.clientX, e.clientY);
    };
    const start = (e: TouchEvent) => { if (e.touches.length === 2) span = gap(e.touches); };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !span) return;
      e.preventDefault();
      const next = gap(e.touches);
      zoomAt(next / span, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
      span = next;
    };
    v.addEventListener("wheel", wheel, { passive: false });
    v.addEventListener("touchstart", start, { passive: true });
    v.addEventListener("touchmove", move, { passive: false });
    return () => { v.removeEventListener("wheel", wheel); v.removeEventListener("touchstart", start); v.removeEventListener("touchmove", move); };
  }, [zoomAt]);

  return (
    <div className="relative h-full min-h-0">
      <div ref={view} tabIndex={0} role="region" aria-label="Diagram preview"
        className="dot-grid h-full cursor-grab touch-pan-x touch-pan-y overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/40 active:cursor-grabbing"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, moved: false };
          // Touch pans natively; clicks on the scrollbar must stay clicks on the scrollbar.
          if (e.pointerType !== "mouse" || e.button !== 0 || e.target === e.currentTarget) return;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
          e.currentTarget.scrollLeft -= e.clientX - d.x;
          e.currentTarget.scrollTop -= e.clientY - d.y;
          drag.current = { x: e.clientX, y: e.clientY, moved: true };
        }}
        // Captured pointers retarget the click to this element, so labels are picked here, not on the <img>.
        onClick={(e) => pick(e, false)}
        onDoubleClick={(e) => pick(e, true)}
      >
        {/* w-max + min-w-full: small diagrams sit in the middle, wide ones scroll without clipping their left edge. */}
        <div className="grid min-h-full w-max min-w-full place-items-center px-6 pb-14 pt-16">
          {/* Shown through <img>, so markup inside the SVG can't run script. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && <img ref={img} src={url} alt={alt} draggable={false}
            title={onPick && "Click a label to find it in the code · double-click to rename it"}
            onLoad={(e) => {
              setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight });
              if (fittedFor.current !== fitKey) { fittedFor.current = fitKey; fit(1); }
            }}
            style={natural.w ? { width: natural.w * zoom, maxWidth: "none" } : undefined}
            className={`rounded-xl bg-white shadow-sm ring-1 ring-line transition-opacity ${faded ? "opacity-50" : ""}`} />}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-col items-end gap-2">
        {url && <div className="pointer-events-auto flex items-center rounded-lg border border-line bg-bg/90 shadow-sm backdrop-blur">
          <IconBtn label="Zoom out" onClick={() => zoomAt(1 / 1.2)}><ZoomOut size={14} /></IconBtn>
          <button type="button" onClick={() => zoomAt(1 / zoom)} className="w-12 text-xs tabular-nums text-fg/70 hover:text-fg" title="Actual size">{Math.round(zoom * 100)}%</button>
          <IconBtn label="Zoom in" onClick={() => zoomAt(1.2)}><ZoomIn size={14} /></IconBtn>
          <IconBtn label="Fit to screen" onClick={() => fit(3)}><Maximize size={14} /></IconBtn>
        </div>}
        <div className="pointer-events-auto w-full empty:hidden">{children}</div>
      </div>
    </div>
  );

  function pick(e: React.MouseEvent, rename: boolean) {
    const i = img.current;
    if (!onPick || !i || drag.current?.moved || (!rename && e.detail !== 1)) return;
    const r = i.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    onPick({ fx: (e.clientX - r.left) / r.width, fy: (e.clientY - r.top) / r.height, x: e.clientX, y: e.clientY, rename });
  }
}
