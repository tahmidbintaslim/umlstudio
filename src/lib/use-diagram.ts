import { useCallback, useEffect, useState } from "react";
import type { Lang } from "./lang";
import { OfflineError, renderDiagram } from "./render";

type Rendered = { key?: string; url?: string; svg?: string; of?: string; error?: string; offline?: boolean };

// Debounced live render. While the source has an error the last good picture stays, but never
// across documents: `key` names the document, and another document's picture is not returned.
export function useDiagram(source: string | null, lang: Lang, key: string, delay = 350) {
  const [out, setOut] = useState<Rendered>({});
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!source?.trim()) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const svg = await renderDiagram(source, lang, ctrl.signal);
        if (ctrl.signal.aborted) return;
        const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
        setOut((p) => { if (p.url) URL.revokeObjectURL(p.url); return { key, url, svg, of: source }; });
      } catch (e) {
        if (!ctrl.signal.aborted)
          setOut((p) => ({ ...(p.key === key ? p : { key }), error: (e as Error).message || "This diagram could not be drawn.", offline: e instanceof OfflineError }));
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, delay);
    return () => { clearTimeout(t); ctrl.abort(); setLoading(false); };
  }, [source, lang, key, delay, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const shown: Rendered = out.key === key ? out : {};
  return { ...shown, loading, retry };
}
