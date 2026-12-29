// Diagrams kept in this browser, one localStorage key each, so nobody loses work without an account.
// The draft is what the editor has open; a diagram joins the library on its first edit.
export type Doc = { id: string; title: string; source: string; cloudId?: string | null };
export type StoredDoc = Doc & { updated: number };

const PREFIX = "umlstudio:doc:";
const DRAFT_KEY = "umlstudio:draft";

export const newId = () => crypto.randomUUID();

// false = the browser refused (storage full or blocked), so the caller can say so.
export function putDoc(d: Doc): boolean {
  try { localStorage.setItem(PREFIX + d.id, JSON.stringify({ ...d, updated: Date.now() })); return true; } catch { return false; }
}

export function removeDoc(id: string) {
  try { localStorage.removeItem(PREFIX + id); } catch {}
}

export function listDocs(): StoredDoc[] {
  const docs: StoredDoc[] = [];
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(PREFIX)) continue;
      try {
        const d = JSON.parse(localStorage.getItem(key)!);
        if (typeof d?.source === "string") docs.push({ title: "Untitled", updated: 0, ...d, id: key.slice(PREFIX.length) });
      } catch {} // one unreadable entry must not hide the others
    }
  } catch {}
  return docs.sort((a, b) => b.updated - a.updated);
}

export type Draft = Omit<Doc, "id"> & { id?: string; dirty?: boolean };

export function readDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    return typeof d?.source === "string" && d.source ? { ...d, title: d.title || "Untitled" } : null;
  } catch { return null; }
}

export function writeDraft(d: Draft): boolean {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); return true; } catch { return false; }
}
