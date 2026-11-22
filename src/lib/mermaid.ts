import { usesElk } from "./style";

let elkLoaded = false;

// Client-only Mermaid rendering. Returns standalone SVG text that displays correctly inside <img>.
export async function renderMermaid(src: string): Promise<string> {
  const mermaid = (await import("mermaid")).default;
  // ELK (cleaner layout for big graphs) is ~1 MB, so it loads only when a diagram asks for it.
  if (!elkLoaded && usesElk(src)) {
    mermaid.registerLayoutLoaders((await import("@mermaid-js/layout-elk")).default);
    elkLoaded = true;
  }
  // htmlLabels off: <foreignObject> labels don't render reliably when the SVG is shown as an image.
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "default", handDrawnSeed: 1, htmlLabels: false, flowchart: { htmlLabels: false } });
  await mermaid.parse(src); // throws a readable syntax error before render touches the DOM
  const { svg } = await mermaid.render(`m${Math.random().toString(36).slice(2)}`, src);
  const el = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
  const vb = el.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
  // Mermaid emits width="100%"; give it an intrinsic size or <img> collapses to 300x150.
  if (vb?.length === 4) {
    el.setAttribute("width", String(Math.ceil(vb[2])));
    el.setAttribute("height", String(Math.ceil(vb[3])));
    el.removeAttribute("style");
  }
  return new XMLSerializer().serializeToString(el);
}

// Rasterise an SVG string to PNG. bg null = transparent. Scale is capped to stay within browser canvas limits.
export async function svgToPng(svg: string, scale = 2, bg: string | null = "#fff"): Promise<Blob | null> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = url; });
    const k = Math.min(scale, 16384 / Math.max(img.naturalWidth, img.naturalHeight, 1));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    const ctx = c.getContext("2d")!;
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob(ok, "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}
