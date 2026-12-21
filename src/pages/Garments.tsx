import { useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Seo, breadcrumbs, fit, listOf } from "../components/Seo";
import { Crumbs } from "../components/Crumbs";
import { GarmentCard } from "../components/GarmentCard";
import { TitleRule } from "../components/Icons";
import { countOf, store, type GarmentFilter } from "../lib/store";
import { useSheet } from "../lib/sheet";
import { FilterBar, Applied, Options, Cross, type Facet } from "../components/Filters";
import { SITE } from "../data/site";

const LIST = (v: string | null) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);

export function Garments() {
  // Filter state lives in the address (?in=tops,hoodies&takes=embroidery&colour=navy), so a filtered list can be
  // linked to (the services page does), shared, and comes back on Back. Unknown values are ignored.
  const [params, setParams] = useSearchParams();
  const sheet = useSheet("filters", { keepSearch: true, until: "(min-width: 48em)" });
  const colours = store.colours();
  const f: GarmentFilter = {
    in: store.categories().map((c) => c.handle).filter((h) => LIST(params.get("in")).includes(h)),
    takes: store.methods().map((m) => m.id).filter((m) => LIST(params.get("takes")).includes(m)),
    colour: colours.map((c) => c.slug).filter((c) => LIST(params.get("colour")).includes(c)),
  };
  const write = (next: GarmentFilter) => {
    const p = new URLSearchParams();
    if (next.in.length) p.set("in", next.in.join(","));
    if (next.takes.length) p.set("takes", next.takes.join(","));
    if (next.colour.length) p.set("colour", next.colour.join(","));
    // Replace, keep the sheet's history entry, and leave the page where it is.
    setParams(p, { replace: true, preventScrollReset: true, state: sheet.state });
  };
  const toggle = (key: string, value: string) => {
    const k = key as keyof GarmentFilter, cur = f[k] as string[];
    write({ ...f, [k]: cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value] });
  };
  const clear = () => write({ in: [], takes: [], colour: [] });
  // Each value's count is how many garments have it, with the other filters as they are.
  const count = (k: keyof GarmentFilter, v: string) => store.filter({ ...f, [k]: [v] }).length;
  const facets: Facet[] = [
    { key: "in", label: "Type", chosen: f.in, options: store.categories().map((c) => ({ value: c.handle, label: c.title, count: count("in", c.handle) })) },
    { key: "takes", label: "Decoration", chosen: f.takes, options: store.methods().map((m) => ({ value: m.id, label: m.label, count: count("takes", m.id) })) },
    { key: "colour", label: "Colour", chosen: f.colour, options: colours.map((c) => ({ value: c.slug, label: c.name, hex: c.hex, count: count("colour", c.slug) })) },
  ].filter((x) => x.options.length > 1); // a filter with one value filters nothing
  const applied = f.in.length + f.takes.length + f.colour.length;
  const list = store.filter(f);
  const groups = store.categories().map((c) => ({ c, items: list.filter((g) => g.category === c.handle) })).filter((x) => x.items.length);
  const n = (k: number) => countOf(k);
  const all = store.garments().length;
  const countLine = useRef<HTMLParagraphElement>(null);
  return (
    <>
      <Seo title="Garments: polos, hoodies and caps" path="/garments" description={fit(`${countOf(all, "sample garment")} we decorate: ${listOf(store.categories().filter((c) => store.garments({ category: c.handle }).length).map((c) => c.title.toLowerCase()))}, with colours and positions.`, "The London Logo Lab, Tooting.", `From ${SITE.minimumOrder}, ready ${SITE.turnaround}.`)}
        jsonLd={[breadcrumbs([{ name: "Home", path: "/" }, { name: "Garments", path: "/garments" }]), { "@context": "https://schema.org", "@type": "CollectionPage", name: "Garments", description: "Sample garment range for embroidery and print." }]} />

      <section className="wrap flex flex-col gap-4 pb-6 pt-4 lg:pt-8">
        <Crumbs trail={[{ to: "/", label: "Home" }]} here="Garments" />
        <h1>Garments</h1>
        <TitleRule className="text-rust" />
        <p className="t-lede">{countOf(all, "sample garment")} to show the range. Each one shows its colours, how it can be decorated and where your logo can go. Every garment from {SITE.minimumOrder}, ready {SITE.turnaround}.</p>
        <p className="text-mute">Prices per garment are to come: from <span className="whitespace-nowrap">£[PRICE]</span>.</p>
      </section>

      {/* Filters. From 768px a row of filter buttons, each opening its values; on a phone one Filter button opens a
          sheet. Both tick several values at once and change the results as they go. */}
      <section aria-labelledby="f-head" className="border-y-2 border-ink">
        <h2 id="f-head" className="sr-only">Filter garments</h2>
        <div className="wrap flex flex-col gap-3 py-3">
          <div className="hidden md:block"><FilterBar facets={facets} toggle={toggle} /></div>
          <div className="md:hidden">
            <button type="button" className="chip gap-2" aria-expanded={sheet.open} aria-controls="filter-sheet" onClick={sheet.show}>
              <FilterIcon />Filter{applied > 0 && <span className="count">{applied}<span className="sr-only"> applied</span></span>}
            </button>
          </div>
        </div>
      </section>

      <section className="wrap pb-4 pt-5">
        <h2 className="sr-only">Results</h2>
        <div className="flex flex-col gap-2 pb-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
          <p ref={countLine} tabIndex={-1} className="min-h-11 content-center font-semibold" aria-live="polite">{n(list.length)}{applied ? " match" + (list.length === 1 ? "es" : "") + " your filters" : ""}</p>
          <Applied facets={facets} toggle={toggle} clear={clear} after={countLine} />
        </div>
        {groups.length ? groups.map(({ c, items }) => (
          <div key={c.handle} className="grid gap-x-10 gap-y-5 border-t border-ink py-8 lg:grid-cols-[minmax(0,0.3fr)_minmax(0,1fr)] lg:py-10">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h3 className="t-head">{c.title}</h3>
              <p className="mt-2 max-w-[28em] text-mute">{c.blurb}</p>
            </div>
            <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-y-8">{items.map((g) => <GarmentCard key={g.handle} g={g} colours={f.colour} level={4} />)}</div>
          </div>
        )) : (
          <div className="flex flex-col items-start gap-3 border-t border-ink py-10">
            <p className="t-sub">No garment matches all of these filters.</p>
            <p className="text-mute">Remove a filter above, or clear them all to see {all === 1 ? "the garment" : `all ${all} garments`}.</p>
            <button type="button" onClick={() => { clear(); countLine.current?.focus(); }} className="btn btn-ghost">Clear all filters</button>
          </div>
        )}
      </section>

      {sheet.open && (
        <div className="sheet-wrap md:hidden">
          <div className="backdrop" onClick={sheet.hide} aria-hidden="true" />
          <div ref={sheet.panel} id="filter-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" className="sheet">
            <div className="flex items-center justify-between gap-3 border-b-2 border-ink py-2 pl-5 pr-2">
              <h2 id="sheet-title" className="t-sub">Filter garments</h2>
              <button type="button" data-autofocus onClick={sheet.hide} className="icon-btn inline-flex h-11 w-11 items-center justify-center rounded-xs" aria-label="Close filters"><Cross size={22} /></button>
            </div>
            <div className="sheet-scroll flex flex-col gap-6 px-5 py-4">
              {facets.map((x) => (
                <fieldset key={x.key}>
                  <legend className="label mb-1 text-mute">{x.label}{x.chosen.length > 0 && `: ${x.chosen.length} chosen`}</legend>
                  <Options facet={x} toggle={toggle} />
                </fieldset>
              ))}
            </div>
            <div className="sheet-foot flex items-center gap-3 border-t-2 border-ink px-5 pt-3">
              <button type="button" onClick={clear} disabled={!applied} className="link px-1 disabled:text-mute disabled:no-underline">Clear all</button>
              <button type="button" onClick={sheet.hide} className="btn btn-orange ml-auto flex-1">Show {n(list.length)}</button>
            </div>
          </div>
        </div>
      )}

      <section className="bg-stone">
        <div className="wrap grid gap-6 py-12 md:grid-cols-[minmax(0,1fr)_auto] md:items-center lg:py-16">
          <div className="flex flex-col gap-3"><h2 className="max-w-[16em]">If it isn't here, tell us the brand and style code.</h2><p className="measure text-mute">Which other suppliers' garments we decorate, and whether we take your own, is to come: [OWN GARMENT POLICY].</p></div>
          <Link to="/quote" className="btn btn-orange self-start md:self-auto">Build a quote</Link>
        </div>
      </section>
    </>
  );
}

const FilterIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
);
