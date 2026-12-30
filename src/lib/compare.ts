// Brand comparison on the home page. Every cell comes from the vendor's own page in `source`, read on CHECKED.
// Update the facts and the date together.
export const CHECKED = "29 December 2026";

export const ROWS = [
  { key: "free", label: "Free plan" },
  { key: "unlimited", label: "Unlimited diagrams" },
  { key: "code", label: "Diagrams from code" },
  { key: "ai", label: "AI on the free plan" },
  { key: "live", label: "Edit together, live" },
  { key: "open", label: "Open source" },
  { key: "pick", label: "Pick it for" },
] as const;

type Cells = Record<(typeof ROWS)[number]["key"], string>;
export type Brand = { id: string; name: string; source: string; cells: Cells };

export const US: Cells = {
  free: "Everything", unlimited: "Free", code: "PlantUML, Mermaid, D2, Graphviz, BPMN", ai: "3 a day, 25 with an account",
  live: "No, share by link", open: "Yes, MIT", pick: "Diagrams from text, code or a photo",
};

export const BRANDS: Brand[] = [
  { id: "drawio", name: "draw.io", source: "https://www.drawio.com/", cells: {
    free: "Everything", unlimited: "Free", code: "Imports Mermaid and PlantUML", ai: "Built in", live: "Yes", open: "Yes, Apache 2.0", pick: "Placing every shape by hand" } },
  { id: "lucid", name: "Lucidchart", source: "https://www.lucidchart.com/pages/pricing", cells: {
    free: "3 documents, 75 shapes each", unlimited: "From $9 a month", code: "Mermaid", ai: "Included", live: "Yes", open: "No", pick: "A managed company workspace" } },
  { id: "miro", name: "Miro", source: "https://miro.com/pricing/", cells: {
    free: "3 editable boards", unlimited: "From $8 a month each", code: "Mermaid, PlantUML", ai: "Limited trial", live: "Yes", open: "No", pick: "Workshops with a whole team" } },
  { id: "excalidraw", name: "Excalidraw", source: "https://plus.excalidraw.com/pricing", cells: {
    free: "1 scene", unlimited: "From $6 a month each", code: "Mermaid", ai: "10 a day", live: "Yes", open: "Yes, MIT", pick: "Sketching together, live" } },
  { id: "eraser", name: "Eraser", source: "https://www.eraser.io/pricing", cells: {
    free: "3 files", unlimited: "From $45 a month each", code: "Its own syntax", ai: "3 credits", live: "Yes", open: "No", pick: "Diagrams of live cloud accounts" } },
  { id: "mermaid", name: "Mermaid", source: "https://mermaid.ai/pricing", cells: {
    free: "3 diagrams", unlimited: "From $10 a month each", code: "Mermaid", ai: "15 credits", live: "Paid plans", open: "Core library only", pick: "Teams that only use Mermaid" } },
];
