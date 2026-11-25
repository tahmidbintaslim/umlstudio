"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

// Last-resort fallback when the root layout itself fails. It replaces the whole document, so it
// can't rely on globals.css or the theme class; inline styles follow the OS color scheme instead.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error); // no-op without NEXT_PUBLIC_SENTRY_DSN
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", colorScheme: "light dark" }}>
        <title>Something went wrong · UML Studio</title>
        <main role="alert" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 16, textAlign: "center" }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 600 }}>Something went wrong</h1>
            <p style={{ opacity: 0.7, maxWidth: 420 }}>UML Studio hit an unexpected error. Your local drafts are still saved in this browser.</p>
            <p style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 24 }}>
              <button type="button" onClick={() => retry()} style={{ height: 44, padding: "0 24px", borderRadius: 8, border: 0, background: "#6366f1", color: "#fff", fontWeight: 500, cursor: "pointer" }}>
                Try again
              </button>
              {/* Full reload on purpose: the app shell is what failed. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" style={{ height: 44, padding: "0 24px", borderRadius: 8, border: "1px solid #a1a1aa", display: "inline-flex", alignItems: "center", color: "inherit", textDecoration: "none" }}>
                Go home
              </a>
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
