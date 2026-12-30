"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

// Microsoft Clarity (heatmaps, session replay). Loads only on the live site, only when a project id
// is set, and only after the visitor allows it. The id is a public tag id, not a secret.
const ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;
const HOST = "umlstudio.tahmid.space";
const KEY = "umlstudio:analytics";

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

function loadClarity() {
  const w = window as Window & { clarity?: ClarityFn };
  if (w.clarity || !ID) return;
  const clarity: ClarityFn = (...args) => (clarity.q = clarity.q || []).push(args);
  w.clarity = clarity;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${ID}`;
  document.head.appendChild(s);
  clarity("consent");
}

const read = () => {
  if (!ID || window.location.hostname !== HOST) return "off";
  try {
    return localStorage.getItem(KEY) ?? "ask";
  } catch {
    return "ask";
  }
};
const subscribe = () => () => {};

export function Clarity() {
  const stored = useSyncExternalStore(subscribe, read, () => "off");
  const [picked, setPicked] = useState<"yes" | "no" | null>(null);
  const choice = picked ?? stored;
  useEffect(() => {
    if (choice === "yes") loadClarity();
  }, [choice]);

  const choose = (value: "yes" | "no") => {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      // Not remembered; asked again next visit.
    }
    setPicked(value);
  };

  if (choice !== "ask") return null;
  return (
    <section
      aria-label="Analytics choice"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-line bg-bg p-4 text-sm text-fg shadow-lg"
    >
      <p className="min-w-64 flex-1">
        Can we use Microsoft Clarity to see how people use this site? It records clicks and scrolls, with all text masked.{" "}
        <Link href="/privacy" className="underline">Details</Link>
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={() => choose("no")} className="h-9 rounded-md border border-line px-4 font-medium hover:bg-muted">No thanks</button>
        <button type="button" onClick={() => choose("yes")} className="h-9 rounded-md bg-accent px-4 font-medium text-on-accent hover:bg-accent/90">Allow</button>
      </div>
    </section>
  );
}

/** Privacy page: forget the saved choice, so the question shows again. */
export function ClarityChoice() {
  return (
    <button
      type="button"
      className="mt-2 underline"
      onClick={() => {
        try {
          localStorage.removeItem(KEY);
        } catch {}
        window.location.reload();
      }}
    >
      Change your analytics choice
    </button>
  );
}
