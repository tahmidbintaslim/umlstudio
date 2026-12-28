import { ImageResponse } from "next/og";
import { MarkPaths } from "@/components/logo-mark";

export const alt = "UML Studio: diagrams for ChatGPT and Claude through a hosted MCP server, editable afterwards";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#0b0b0f", color: "#e4e4e7", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 96 96">
            <MarkPaths />
          </svg>
          <span style={{ fontSize: 44, fontWeight: 700 }}>UML Studio</span>
        </div>
        <div style={{ marginTop: 48, fontSize: 68, fontWeight: 700, lineHeight: 1.1, display: "flex", flexWrap: "wrap" }}>
          Diagrams for ChatGPT and Claude,&nbsp;<span style={{ color: "#818cf8" }}>editable afterwards</span>
        </div>
        <div style={{ marginTop: 32, fontSize: 30, color: "#a1a1aa" }}>
          Hosted MCP server · PlantUML · Mermaid · D2 · Graphviz · Free & open source
        </div>
      </div>
    ),
    size,
  );
}
