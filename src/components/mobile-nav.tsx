"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useAuth } from "@clerk/nextjs";

type NavLink = { href: string; label: string; external?: boolean };

// Phone-sized menu for the marketing header, whose inline links are hidden below `md`.
export function MobileNav({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  // The menu belongs to the page it was opened on, so navigating closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null);
  const { isLoaded, isSignedIn } = useAuth();

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const item = "block rounded-md px-3 py-2.5 text-base hover:bg-muted";
  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen(!open)}
        className="grid size-9 place-items-center rounded-md hover:bg-muted"
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="absolute inset-x-0 top-16 border-b border-line bg-bg px-4 py-3 shadow-lg">
          {links.map(({ href, label, external }) =>
            external ? (
              <a key={href} href={href} className={item}>{label}</a>
            ) : (
              <Link key={href} href={href} className={item} onClick={() => setOpen(false)}>{label}</Link>
            ),
          )}
          {isLoaded && !isSignedIn && (
            <Link href="/sign-in" className={`${item} sm:hidden`} onClick={() => setOpen(false)}>Sign in</Link>
          )}
        </nav>
      )}
    </div>
  );
}
