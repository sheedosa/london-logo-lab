import { Garment } from "./Garment";
import { VLink, garmentVT } from "./VLink";
import { colourSlug, methodList, showColour, type Garment as G } from "../lib/store";

/** A garment in a listing: a row on phones, a tile from `lg`. The drawing carries over to the garment's own page. */
/** With a colour filter on, the drawing is in the first chosen colour the garment comes in. */
/** `level` is the heading level of the garment's name: 4 where the card sits under a category heading. */
export function GarmentCard({ g, colours = [], level = 3 }: { g: G; colours?: string[]; level?: 3 | 4 }) {
  const c = g.colours.find((x) => colours.includes(colourSlug(x.name))) ?? showColour(g);
  const Name = level === 4 ? "h4" : "h3";
  return (
    <VLink to={`/garments/${g.handle}`} className="group grid grid-cols-[104px_minmax(0,1fr)] items-center gap-4 lg:flex lg:flex-col lg:items-stretch lg:gap-2.5">
      <div className="relative rounded-xs bg-stone p-2 lg:p-4">
        <div style={garmentVT(g.handle)}><Garment kind={g.kind} colour={c.hex} positions={g.positions.slice(0, 1)} title={g.title} className="mx-auto aspect-[10/11] w-full max-w-[220px]" /></div>
      </div>
      <div>
        <Name className="font-display text-[1.0625rem] font-bold leading-[1.22] underline-offset-4 group-hover:underline">{g.title}</Name>
        {g.badge && <p className="t-small font-semibold">{g.badge}</p>}
        <p className="t-small text-mute">{methodList(g.methods)}</p>
        <ul className="mt-1.5 flex flex-wrap items-center gap-1" aria-label={`Colours: ${g.colours.map((x) => x.name).join(", ")}`}>
          {g.colours.map((x) => <li key={x.name} className="h-3.5 w-3.5 rounded-[2px] border border-ink" style={{ backgroundColor: x.hex }} />)}
        </ul>
      </div>
    </VLink>
  );
}
