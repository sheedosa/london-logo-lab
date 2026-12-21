// All garment, decoration and pricing data goes through this module. Preview mode reads garments.json; at launch
// the same interface can be backed by the group's Shopify store or the workshop's own price list.
import data from "../data/garments.json";

export type Method = "embroidery" | "screen" | "dtf" | "vinyl";
export type GarmentKind = "polo" | "polo-long" | "tee" | "sweat" | "hoodie" | "zip" | "fleece" | "softshell" | "vest" | "cap" | "beanie" | "apron";
export type PositionId = "left-chest" | "right-chest" | "back" | "sleeve" | "front" | "side" | "bib" | "hem";
export type Colour = { name: string; hex: string };
export type Garment = {
  handle: string;
  title: string;
  kind: GarmentKind;
  category: string;
  badge?: string;
  blurb: string;
  details: string;
  sizes: string;
  methods: Method[];
  positions: PositionId[];
  sampleBase: number; // SAMPLE figure for the preview formula only
  colours: Colour[];
};
export type Category = { handle: string; title: string; blurb: string };
export type Position = { id: PositionId; label: string; size: string };
/** A decoration method. `sample` feeds the preview formula only: per-position cost and a factor per quantity band. */
export type MethodInfo = { id: Method; label: string; line: string; positions: PositionId[]; sample: { small: number; large: number; bands: number[] } };

type Data = { categories: Category[]; methods: MethodInfo[]; positions: Position[]; garments: Garment[] };

const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const words = (id: string) => { const t = String(id).replace(/[-_]+/g, " ").trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

/** The data file is the owner's to edit (v11). This makes whatever is in it safe to draw: a garment missing its
 *  colours, with a decoration or position the file does not define, or filed under a category that is not listed,
 *  still shows instead of stopping the page. Nothing is invented: a gap is filled with a plain neutral value. */
function tidy(raw: Partial<Data>): Data {
  const methods = list<MethodInfo>(raw.methods).filter((m) => m && m.id && m.sample && Array.isArray(m.sample.bands));
  const positions = list<Position>(raw.positions).filter((p) => p && p.id);
  const known = new Set(positions.map((p) => p.id));
  const garments = list<Garment>(raw.garments).filter((g) => g && typeof g.handle === "string" && g.handle && typeof g.title === "string").map((g) => {
    const ms = list<Method>(g.methods).filter((m) => methods.some((x) => x.id === m));
    const ps = list<PositionId>(g.positions).filter((p) => known.has(p));
    const cs = list<Colour>(g.colours).filter((c) => c && typeof c.name === "string" && /^#[0-9a-f]{6}$/i.test(c.hex ?? ""));
    return {
      ...g, blurb: g.blurb ?? "", details: g.details ?? "", sizes: g.sizes ?? "", category: g.category ?? "",
      sampleBase: Number.isFinite(g.sampleBase) ? g.sampleBase : 0,
      methods: ms.length ? ms : methods.slice(0, 1).map((m) => m.id),
      positions: ps.length ? ps : positions.slice(0, 1).map((p) => p.id),
      colours: cs.length ? cs : [{ name: "Colour to come", hex: "#e6dfd0" }],
    };
  }).filter((g) => g.methods.length && g.positions.length);
  // A garment filed under a category the file does not list gets that category added, named from its handle.
  const categories = list<Category>(raw.categories).filter((c) => c && c.handle).map((c) => ({ ...c, title: c.title ?? words(c.handle), blurb: c.blurb ?? "" }));
  for (const g of garments) if (!categories.some((c) => c.handle === g.category)) categories.push({ handle: g.category, title: g.category ? words(g.category) : "Other garments", blurb: "" });
  return { categories, methods, positions, garments };
}
const d = tidy(data as unknown as Partial<Data>);
const NO_METHOD: MethodInfo = { id: "embroidery", label: "Decoration", line: "", positions: [], sample: { small: 0, large: 0, bands: [1, 1, 1, 1] } };

export const store = {
  categories: (): Category[] => d.categories,
  category: (handle: string) => d.categories.find((c) => c.handle === handle),
  garments: (f: { category?: string; method?: Method | null } = {}): Garment[] =>
    d.garments.filter((g) => (!f.category || f.category === "all" || g.category === f.category) && (!f.method || g.methods.includes(f.method))),
  garment: (handle: string) => d.garments.find((g) => g.handle === handle),
  /** Picks a garment for a fixed place on a page (a drawing, the ticket's first garment): the named one if the
   *  owner still lists it, otherwise the first of the same kind, otherwise the first garment. Undefined only when
   *  the file has no garments at all. */
  pick: (handle: string, kind?: GarmentKind): Garment | undefined =>
    d.garments.find((g) => g.handle === handle) ?? (kind ? d.garments.find((g) => g.kind === kind) : undefined) ?? d.garments[0],
  /** What a page needs to draw a garment as an illustration: the kind and the name. The drawing itself lives in
   *  the code, so it can still be drawn after the owner has renamed or removed the garment it was named after. */
  drawn: (handle: string, kind: GarmentKind, title: string): { kind: GarmentKind; title: string } => {
    const g = d.garments.find((x) => x.handle === handle) ?? d.garments.find((x) => x.kind === kind);
    return g ? { kind: g.kind, title: g.title } : { kind, title };
  },
  positions: (): Position[] => d.positions,
  position: (id: PositionId): Position => d.positions.find((p) => p.id === id) ?? { id, label: words(id), size: "" },
  methods: (): MethodInfo[] => d.methods,
  method: (id: Method): MethodInfo => d.methods.find((m) => m.id === id) ?? d.methods[0] ?? NO_METHOD,
  /** Every colour in the range, most common first, each with a slug for the address and how many garments come in it.
   *  Built from the data, so a new colour shows up as a filter value by itself. */
  colours: (): (Colour & { slug: string; count: number })[] => {
    const m = new Map<string, Colour & { slug: string; count: number }>();
    for (const g of d.garments) for (const c of g.colours) {
      const k = colourSlug(c.name), x = m.get(k);
      if (x) x.count++; else m.set(k, { ...c, slug: k, count: 1 });
    }
    return [...m.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  },
  /** The garments list filters: several values within one filter widen it (or), different filters narrow it (and). */
  filter: (f: GarmentFilter): Garment[] => d.garments.filter((g) => matches(g, f)),
  /** Positions this garment offers for this decoration. */
  positionsFor: (g: Garment, m: Method): PositionId[] => g.positions.filter((p) => d.methods.find((x) => x.id === m)?.positions.includes(p)),
};

export type GarmentFilter = { in: string[]; takes: Method[]; colour: string[] };
/** The colour a garment is drawn in when nothing has been chosen: its second colour, as the cards always have. */
export const showColour = (g: Garment): Colour => g.colours[Math.min(1, g.colours.length - 1)];
/** "1 garment", "12 garments" */
export const countOf = (n: number, one = "garment", many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const colourSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const matches = (g: Garment, f: GarmentFilter) =>
  (!f.in.length || f.in.includes(g.category)) &&
  (!f.takes.length || f.takes.some((m) => g.methods.includes(m))) &&
  (!f.colour.length || g.colours.some((c) => f.colour.includes(colourSlug(c.name))));

export const methodLabel = (m: Method) => store.method(m).label;
/** "Embroidery, screen print, DTF or vinyl" */
export const methodList = (ms: Method[]) =>
  ms.map((m, i) => (i === 0 || m === "dtf" ? methodLabel(m) : methodLabel(m).toLowerCase())).join(", ").replace(/, ([^,]*)$/, " or $1");
