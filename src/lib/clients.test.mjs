import test from "node:test";
import assert from "node:assert/strict";
import { CLIENTS, MCP_URL } from "./clients.ts";

const by = (id) => CLIENTS.find((c) => c.id === id);

test("install links carry the server address in the form each app reads", () => {
  const claude = new URL(by("claude").href);
  assert.equal(claude.searchParams.get("connectorUrl"), MCP_URL);
  assert.equal(claude.searchParams.get("modal"), "add-custom-connector");
  const cursor = new URL(by("cursor").href);
  assert.deepEqual(JSON.parse(atob(cursor.searchParams.get("config"))), { url: MCP_URL });
  assert.equal(JSON.parse(decodeURIComponent(by("vscode").href.split("?")[1])).url, MCP_URL);
});

test("every assistant has a link or something to copy", () => {
  for (const c of CLIENTS) assert.ok(c.href || c.code, c.id);
});
