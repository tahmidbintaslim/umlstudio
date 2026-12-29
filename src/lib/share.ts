import plantumlEncoder from "plantuml-encoder";

// Share links: /app#<encoded source>[&t=<title>]. The encoder's alphabet has no "&", so links
// made before titles existed (and by the CLI / MCP server) still parse.
export const shareHash = (source: string, title?: string) =>
  plantumlEncoder.encode(source) + (title?.trim() ? `&t=${encodeURIComponent(title.trim().slice(0, 120))}` : "");

// null = not a valid link.
export function parseShareHash(hash: string): { source: string; title?: string } | null {
  const [enc, ...rest] = hash.replace(/^#/, "").split("&");
  try {
    const source = plantumlEncoder.decode(enc);
    if (!source.trim()) return null;
    return { source, title: new URLSearchParams(rest.join("&")).get("t")?.slice(0, 120) || undefined };
  } catch { return null; }
}
