"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";

const ISSUES = "https://github.com/tahmidbintaslim/umlstudio/issues/new/choose";

// Fallback for unexpected errors in any page below the root layout.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error); // no-op without NEXT_PUBLIC_SENTRY_DSN
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main role="alert" className="flex min-h-dvh flex-col items-center justify-center bg-bg px-4 text-center text-fg">
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="mt-3 max-w-md text-fg/70">
        An unexpected error stopped this page from loading. Your local drafts are still saved in this browser.
      </p>
      {digest && <p className="mt-2 font-mono text-xs text-fg/50">Error ID: {digest}</p>}
      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <button type="button" onClick={() => retry()} className="flex h-11 items-center rounded-lg bg-accent px-6 font-medium text-on-accent hover:bg-accent/90">
          Try again
        </button>
        <Link href="/" className="flex h-11 items-center rounded-lg border border-line px-6 font-medium hover:bg-muted">
          Go home
        </Link>
      </div>
      <a href={ISSUES} className="mt-6 text-sm text-accent hover:underline">Report the problem</a>
    </main>
  );
}
