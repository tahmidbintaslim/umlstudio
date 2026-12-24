import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Terms · UML Studio",
  description: "The terms for using UML Studio: your diagrams, the public gallery, AI features and what the service does not promise.",
};

// DRAFT for the owner to read before it goes live. Keep it in step with /privacy and the code it describes.
const CONTACT_EMAIL = "tahmidbintaslimrafi@gmail.com";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Using UML Studio",
    body: [
      "UML Studio is a free diagram editor run by Tahmid Rafi. By using it you agree to these terms. If you do not agree, please do not use it.",
      "You can use the editor without an account. An account is only needed to save diagrams to the cloud or publish them to the gallery.",
    ],
  },
  {
    title: "Your diagrams",
    body: [
      "Your diagrams are yours. We claim no ownership of anything you draw, write or save.",
      "When you save a diagram, we store it so that you can open it again. When you publish one to the gallery, you allow us to show it publicly and you allow other people to open it and use it as a starting point for their own diagrams. You can unpublish or delete it at any time.",
      "Only publish what you have the right to share. Leave out secrets, personal data about other people and anything confidential.",
    ],
  },
  {
    title: "Acceptable use",
    body: [
      "Do not use UML Studio to break the law, to publish content that is abusive, hateful or infringes someone else's rights, to send automated traffic that degrades the service for others, or to try to get into accounts or data that are not yours.",
      "Gallery submissions are reviewed. We may decline or remove a published diagram, and we may suspend an account that breaks these terms.",
    ],
  },
  {
    title: "AI features and rendering",
    body: [
      "AI actions send what you give them to an AI provider, and some diagram types are drawn by outside rendering servers. The privacy page lists which ones. Their own terms apply to that processing.",
      "AI output can be wrong or incomplete. Check a generated diagram before you rely on it.",
    ],
  },
  {
    title: "Open source",
    body: [
      "The UML Studio source code is published under the MIT License. That license covers the code. These terms cover the hosted service at this address.",
    ],
  },
  {
    title: "No warranty",
    body: [
      "The service is provided as is, free of charge, without warranties of any kind. It may change, be unavailable or lose data. Keep your own copy of any diagram that matters to you: every diagram can be exported.",
      "To the extent the law allows, we are not liable for any loss or damage that comes from using the service or from not being able to use it.",
    ],
  },
  {
    title: "Changes and contact",
    body: [
      "We may update these terms. The date below changes when we do, and continued use after a change means you accept the new terms.",
      `Questions, or a request to delete your account: email ${CONTACT_EMAIL}.`,
    ],
  },
];

export default function Terms() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Terms</h1>
        <p className="mt-3 text-fg/70">
          The short version: your diagrams are yours, the service is free and comes without guarantees. See also the{" "}
          <Link href="/privacy" className="underline hover:text-fg">privacy page</Link>.
        </p>
        {SECTIONS.map((s) => (
          <section key={s.title} className="mt-10">
            <h2 className="text-lg font-semibold">{s.title}</h2>
            {s.body.map((p) => <p key={p} className="mt-2 text-fg/80">{p}</p>)}
          </section>
        ))}
        <p className="mt-10 text-sm text-fg/60">Last updated: 24 December 2026</p>
      </main>
      <SiteFooter />
    </div>
  );
}
