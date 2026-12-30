// Every way to add UML Studio to an AI assistant. Link formats come from each vendor's own docs (checked 2026-12-29):
// claude.com/docs/connectors, cursor.com/docs/mcp/install-links, code.visualstudio.com/api/extension-guides/ai/mcp,
// developers.openai.com/api/docs/mcp.
export const MCP_URL = "https://umlstudio.tahmid.space/mcp";

const vscode = { name: "umlstudio", type: "http", url: MCP_URL };

export type Client = { id: string; name: string; href?: string; code?: string; steps?: string };

export const CLIENTS: Client[] = [
  {
    id: "claude", name: "Claude",
    href: `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent("UML Studio")}&connectorUrl=${encodeURIComponent(MCP_URL)}`,
    steps: "Opens Claude with the details filled in. It then works on the web, desktop and phone.",
  },
  { id: "claudecode", name: "Claude Code", code: `claude mcp add --transport http umlstudio ${MCP_URL}` },
  { id: "codex", name: "Codex", code: `codex mcp add umlstudio --url ${MCP_URL}` },
  {
    id: "cursor", name: "Cursor",
    href: `cursor://anysphere.cursor-deeplink/mcp/install?name=umlstudio&config=${encodeURIComponent(btoa(JSON.stringify({ url: MCP_URL })))}`,
    code: JSON.stringify({ mcpServers: { umlstudio: { url: MCP_URL } } }),
    steps: "Or paste this into ~/.cursor/mcp.json.",
  },
  {
    id: "vscode", name: "VS Code",
    href: `vscode:mcp/install?${encodeURIComponent(JSON.stringify(vscode))}`,
    code: `code --add-mcp '${JSON.stringify(vscode)}'`,
    steps: "Or run this in a terminal.",
  },
  {
    id: "chatgpt", name: "ChatGPT", href: "https://chatgpt.com/plugins", code: MCP_URL,
    steps: "Press the plus button, choose “Add custom MCP server” and paste this address.",
  },
];
