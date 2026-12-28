import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { Track } from "@/components/track";
import { Clarity } from "@/components/clarity";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const description =
  "Ask ChatGPT or Claude for a diagram through the hosted MCP server, then edit it in UML Studio. Free and open source. Also write PlantUML, Mermaid, D2 or Graphviz yourself, sketch on a whiteboard, or use the built-in AI.";

export const metadata: Metadata = {
  metadataBase: new URL("https://umlstudio.tahmid.space"),
  title: { default: "UML Studio · AI diagrams from text, code or a photo", template: "%s" },
  description,
  keywords: ["PlantUML", "Mermaid", "UML", "ER diagram", "architecture diagram", "AI diagram generator", "text to diagram", "image to diagram", "sequence diagram", "open source"],
  openGraph: { title: "UML Studio", description, url: "/", siteName: "UML Studio", type: "website" },
  twitter: { card: "summary_large_image", title: "UML Studio", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      {/* Clarity masks every element in replays: diagram source shows as text in the editor and preview. */}
      <body data-clarity-mask="true">
        <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up" signInFallbackRedirectUrl="/app" signUpFallbackRedirectUrl="/app">
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            {children}
            <Toaster position="bottom-center" richColors />
          </ThemeProvider>
        </ClerkProvider>
        <Track />
        <Clarity />
      </body>
    </html>
  );
}
