import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { store, type Method, type PositionId } from "./store";

// The quote the visitor is building, remembered on this device. At launch the same object is what gets sent
// to the workshop (and could be saved against a customer account for re-orders).
/** The lines of the job ticket. `done` records the ones the visitor has chosen for themselves. */
export type LineId = "garment" | "colour" | "qty" | "method" | "positions" | "logo";
export const LINES: LineId[] = ["garment", "colour", "qty", "method", "positions", "logo"];
export type Logo = { kind: "image"; dataUrl: string; name: string } | { kind: "text"; text: string };
export type Quote = {
  garment: string;
  colour: string;
  qty: number;
  method: Method;
  positions: PositionId[];
  logo: Logo | null;
  done?: LineId[];
  contact: { name: string; org: string; email: string; notes: string };
};

export const BANDS = [
  { min: 1, max: 9, label: "1 to 9" },
  { min: 10, max: 24, label: "10 to 24" },
  { min: 25, max: 49, label: "25 to 49" },
  { min: 50, max: Infinity, label: "50+" },
] as const;
export type Band = (typeof BANDS)[number];
export const bandFor = (qty: number): Band => BANDS.find((b) => qty >= b.min && qty <= b.max) ?? BANDS[0];

// SAMPLE pricing formula. Every figure here and in garments.json is illustrative and is replaced by the workshop's
// price list at launch. Per item = garment base x garment band factor + each position's decoration cost x that
// decoration's band factor (screen print falls fastest with quantity, DTF and vinyl stay nearly flat).
const GARMENT_BANDS = [1, 0.92, 0.85, 0.8];
const isLarge = (p: PositionId) => p === "back";

export function estimate(q: Pick<Quote, "garment" | "qty" | "method" | "positions">) {
  const g = store.garment(q.garment);
  if (!g) return null;
  const band = bandFor(q.qty);
  const i = BANDS.indexOf(band);
  const m = store.method(q.method).sample;
  const garment = g.sampleBase * GARMENT_BANDS[i];
  const decoration = q.positions.reduce((s, p) => s + (isLarge(p) ? m.large : m.small) * m.bands[i], 0);
  const perItem = garment + decoration;
  return { perItem, total: perItem * q.qty, band, decoration, garment };
}
export const gbp = (n: number) => `£${n.toFixed(2)}`;

// The ticket's first garment. Read from the store, so it follows the owner's data: the classic polo in navy with an
// embroidered left chest while the file has them, otherwise the first garment with its own first choices.
const first = store.pick("classic-polo", "polo");
const firstMethod: Method = first?.methods.includes("embroidery") ? "embroidery" : first?.methods[0] ?? "embroidery";
const firstPlaces = first ? store.positionsFor(first, firstMethod) : [];
export const DEFAULT_QUOTE: Quote = {
  garment: first?.handle ?? "", colour: first?.colours.find((c) => c.name === "Navy")?.name ?? first?.colours[0].name ?? "", qty: 12, method: firstMethod,
  positions: firstPlaces.includes("left-chest") ? ["left-chest"] : firstPlaces.slice(0, 1), logo: null, done: [],
  contact: { name: "", org: "", email: "", notes: "" },
};

const KEY = "logolab-quote";
const MAX_PERSISTED_LOGO = 400_000; // characters of data URL; bigger logos stay in memory only
/** False for an uploaded logo that is too large to keep on the device: it lasts for this visit only, and the
 *  ticket says so (v11). */
export const logoKept = (logo: Logo | null) => !(logo?.kind === "image" && logo.dataUrl.length > MAX_PERSISTED_LOGO);

/** A picture is made smaller before it is kept, so a phone photograph of a logo survives a reload: drawn into a
 *  canvas no more than 900px on its long side. An SVG, a picture that is already small, or a browser that will not
 *  do it, is kept as it came. */
export async function fitLogo(dataUrl: string): Promise<string> {
  if (dataUrl.length <= MAX_PERSISTED_LOGO || dataUrl.startsWith("data:image/svg")) return dataUrl;
  try {
    const img = new Image();
    await new Promise<void>((yes, no) => { img.onload = () => yes(); img.onerror = () => no(new Error("unreadable")); img.src = dataUrl; });
    for (const side of [900, 600, 400]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight, 1));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      // WebP keeps a transparent background and is small; a browser without it answers with PNG.
      const out = c.toDataURL("image/webp", 0.9);
      if (out.startsWith("data:image/") && out.length <= MAX_PERSISTED_LOGO) return out;
    }
  } catch { /* keep the file as it came; the ticket says it will not survive a reload */ }
  return dataUrl;
}

type Ctx = { quote: Quote; saved: boolean; /** True once the quote saved on this device has been read. */ ready: boolean; update: (patch: Partial<Quote>) => void; choose: (patch: Partial<Quote>, line: LineId) => void; /** Starts a new ticket. With `keepContact` the name, email and notes already typed stay. */ reset: (opts?: { keepContact?: boolean }) => void };
const QuoteContext = createContext<Ctx>({ quote: DEFAULT_QUOTE, saved: false, ready: false, update: () => {}, choose: () => {}, reset: () => {} });

/** Adds a ticket line to the list of lines the visitor has chosen. */
export const mark = (done: LineId[] | undefined, line: LineId): LineId[] => (done?.includes(line) ? done : [...(done ?? []), line]);

export function sanitise(q: Quote): Quote {
  const g = store.garment(q.garment);
  if (!g) return DEFAULT_QUOTE;
  const colour = g.colours.some((c) => c.name === q.colour) ? q.colour : g.colours[0].name;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  // Older saved quotes may carry "print" or "both"; anything the garment does not take falls back to its first method.
  // A decoration with no position on this garment is passed over too.
  const usable = g.methods.filter((m) => store.positionsFor(g, m).length);
  const method: Method = usable.includes(q.method) ? q.method : usable[0] ?? g.methods[0];
  const allowed = store.positionsFor(g, method);
  const positions = (Array.isArray(q.positions) ? q.positions : []).filter((p) => allowed.includes(p));
  // A saved logo is kept only when it is what the ticket itself would have written: typed text, or a picture held
  // as a data: address with a name.
  const logo: Logo | null = !q.logo || typeof q.logo !== "object" ? null
    : q.logo.kind === "text" ? (typeof q.logo.text === "string" ? { kind: "text", text: q.logo.text } : null)
    : q.logo.kind === "image" && typeof q.logo.dataUrl === "string" && q.logo.dataUrl.startsWith("data:image/") ? { kind: "image", dataUrl: q.logo.dataUrl, name: str(q.logo.name) || "logo" } : null;
  const c = (q.contact && typeof q.contact === "object" ? q.contact : {}) as Record<string, unknown>;
  const contact = { name: str(c.name), org: str(c.org), email: str(c.email), notes: str(c.notes) };
  // A tick only stays on a line whose value survived: if the garment changed and took the colour, the decoration
  // or a position with it, that line goes back to unticked.
  const dropped: LineId[] = [];
  if (colour !== q.colour) dropped.push("colour");
  if (method !== q.method) dropped.push("method");
  if (!positions.length || positions.length !== (Array.isArray(q.positions) ? q.positions.length : 0)) dropped.push("positions");
  const done = (Array.isArray(q.done) ? q.done : []).filter((l) => LINES.includes(l) && l !== "logo" && !dropped.includes(l));
  return { ...q, colour, method, logo, contact, done, positions: positions.length ? positions : allowed.slice(0, 1), qty: Math.max(1, Math.min(5000, Math.round(q.qty) || 1)) };
}

/** True when the ticket itself differs from a new one (the contact details aside). */
const started = (q: Quote) => { const { contact: _a, ...x } = q, { contact: _b, ...y } = DEFAULT_QUOTE; return JSON.stringify(x) !== JSON.stringify(y); };

export function QuoteProvider({ children }: { children: ReactNode }) {
  // `saved` is true once the visitor has made a choice (now or on an earlier visit); the header strip keys off it.
  // The first render is always the default ticket, the same one the prerendered page shows, so the page is taken
  // over without a mismatch. The quote saved on this device is read straight after, before the browser paints.
  const [state, set] = useState<{ quote: Quote; saved: boolean; ready: boolean }>({ quote: DEFAULT_QUOTE, saved: false, ready: false });
  useLayoutEffect(() => {
    let next = { quote: DEFAULT_QUOTE, saved: false };
    // Contact details kept from "Start again" do not by themselves make a quote: `saved` is about the ticket.
    try { const v = localStorage.getItem(KEY); if (v) { const quote = sanitise({ ...DEFAULT_QUOTE, ...(JSON.parse(v) as Partial<Quote>) }); next = { quote, saved: started(quote) }; } } catch { /* unreadable: start a new ticket */ }
    set((prev) => (prev.ready ? prev : { ...next, ready: true }));
  }, []);
  const quote = state.quote;
  const persist = (q: Quote) => {
    try {
      const logo = q.logo?.kind === "image" && q.logo.dataUrl.length > MAX_PERSISTED_LOGO ? null : q.logo;
      localStorage.setItem(KEY, JSON.stringify({ ...q, logo }));
    } catch { /* private mode or quota: the quote lives in memory for this visit */ }
  };
  const update = (patch: Partial<Quote>) => set((prev) => { const next = sanitise({ ...prev.quote, ...patch }); persist(next); return { quote: next, saved: true, ready: true }; });
  const choose = (patch: Partial<Quote>, line: LineId) => set((prev) => { const next = sanitise({ ...prev.quote, ...patch, done: mark(prev.quote.done, line) }); persist(next); return { quote: next, saved: true, ready: true }; });
  const reset = (opts?: { keepContact?: boolean }) => set((prev) => {
    const contact = opts?.keepContact ? prev.quote.contact : DEFAULT_QUOTE.contact;
    const next = { ...DEFAULT_QUOTE, contact };
    try { if (Object.values(contact).some(Boolean)) persist(next); else localStorage.removeItem(KEY); } catch { /* ignore */ }
    return { quote: next, saved: false, ready: true };
  });
  return <QuoteContext.Provider value={{ quote, saved: state.saved, ready: state.ready, update, choose, reset }}>{children}</QuoteContext.Provider>;
}

export const useQuote = () => useContext(QuoteContext);

/** Plain-text summary the visitor can copy, and what gets sent at launch. */
export function summary(q: Quote): string {
  const g = store.garment(q.garment);
  const e = estimate(q);
  if (!g || !e) return "";
  const lines: string[] = [
    "Quote request: The London Logo Lab",
    `Garment: ${g.title} in ${q.colour}`,
    `Quantity: ${q.qty} (band ${e.band.label})`,
    `Decoration: ${store.method(q.method).label}`,
    `Positions: ${q.positions.map((p) => store.position(p).label).join(", ")}`,
    `Artwork: ${q.logo ? (q.logo.kind === "image" ? `file attached (${q.logo.name})` : `text "${q.logo.text}"`) : "to follow"}`,
    `Sample estimate: from ${gbp(e.perItem)} per item, ${gbp(e.total)} for ${q.qty} (sample formula, not a price)`,
  ];
  if (q.contact.name || q.contact.org || q.contact.email) lines.push(`From: ${[q.contact.name, q.contact.org, q.contact.email].filter(Boolean).join(", ")}`);
  if (q.contact.notes) lines.push(`Notes: ${q.contact.notes}`);
  return lines.join("\n");
}
