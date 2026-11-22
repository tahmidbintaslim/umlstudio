// Find the text label at a point of a rendered diagram (fx, fy are 0..1 fractions of its size).
// The SVG is laid out off-screen to measure text boxes; active content is stripped first,
// because this copy (unlike the <img> preview) lives in the page DOM.
const ACTIVE = "script, foreignObject, iframe, object, embed, animate, set, animateMotion, animateTransform";

export function labelAt(svg: string, fx: number, fy: number): string | null {
  const root = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
  if (root.nodeName !== "svg") return null;
  root.querySelectorAll(ACTIVE).forEach((el) => el.remove());
  for (const el of [root, ...root.querySelectorAll("*")])
    for (const { name } of [...el.attributes])
      if (/^on/i.test(name) || /href$/i.test(name)) el.removeAttribute(name);

  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none";
  host.appendChild(document.importNode(root, true));
  document.body.appendChild(host);
  try {
    const box = host.firstElementChild!.getBoundingClientRect();
    const x = box.left + fx * box.width, y = box.top + fy * box.height;
    // Prefer the text under the point; else the nearest label within ~60px (a click on the box around it).
    let best: string | null = null, score = Infinity;
    for (const t of host.querySelectorAll("text")) {
      const text = t.textContent?.trim();
      if (!text) continue;
      const b = t.getBoundingClientRect();
      const inside = x >= b.left - 3 && x <= b.right + 3 && y >= b.top - 3 && y <= b.bottom + 3;
      const d = inside ? -1 / (b.width * b.height + 1) : Math.hypot(x - (b.left + b.right) / 2, y - (b.top + b.bottom) / 2);
      if (d < score && (inside || d < 60)) { score = d; best = text; }
    }
    return best;
  } finally {
    host.remove();
  }
}
