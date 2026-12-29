import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Page not found · UML Studio" };

// Shown for unknown URLs and for notFound() calls (e.g. a diagram type that doesn't exist).
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <p className="text-sm font-medium text-accent">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">This page doesn&apos;t exist</h1>
        <p className="mt-3 text-fg/70">
          The link may be old or mistyped. Your local drafts are safe; they live in your browser, not at this address.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <Link href="/app" className="flex h-11 items-center gap-2 rounded-lg bg-accent px-6 font-medium text-on-accent hover:bg-accent/90">
            Open the editor <ArrowRight size={16} />
          </Link>
          <Link href="/diagrams" className="flex h-11 items-center rounded-lg border border-line px-6 font-medium hover:bg-muted">
            Browse diagram types
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
