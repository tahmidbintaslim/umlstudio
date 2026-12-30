import { Caveat } from "next/font/google";
import { MarkPaths } from "./logo-mark";

// Wordmark face: Caveat Bold, the closest free match to Excalidraw's hand-drawn Virgil.
export const caveat = Caveat({ subsets: ["latin"], weight: "700", display: "swap", variable: "--font-caveat" });

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden>
      <MarkPaths />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className={`${caveat.className} text-2xl leading-none`}>UML Studio</span>
    </span>
  );
}
