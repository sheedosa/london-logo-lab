import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";

/** One value in a filter: its label, how many garments it would show with the other filters as they are, and an
 *  optional swatch. */
export type Option = { value: string; label: string; count: number; hex?: string };
export type Facet = { key: string; label: string; options: Option[]; chosen: string[] };

const Chev = ({ open }: { open: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-[var(--dur-1)] ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
);
export const Cross = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
);

/** The values of one filter as ticked lines; several can be ticked at once. */
export function Options({ facet, toggle, columns = false }: { facet: Facet; toggle: (key: string, value: string) => void; columns?: boolean }) {
  return (
    <ul className={columns ? "grid gap-x-6 sm:grid-cols-2" : "flex flex-col"}>
      {facet.options.map((o) => {
        const on = facet.chosen.includes(o.value), off = !on && o.count === 0;
        return (
          <li key={o.value}>
            <label className={`opt ${off ? "text-mute" : ""}`}>
              <input type="checkbox" checked={on} disabled={off} onChange={() => toggle(facet.key, o.value)} />
              {o.hex && <span className="h-5 w-5 shrink-0 rounded-[2px] border border-ink" style={{ backgroundColor: o.hex }} aria-hidden="true" />}
              <span className="min-w-0 flex-1">{o.label}</span>
              <span className="t-small tabular-nums text-mute" aria-hidden="true">{o.count}</span>
              <span className="sr-only">, {o.count} {o.count === 1 ? "garment" : "garments"}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/** From 768px: the filters as one row of buttons, each opening its values under it. Escape, a click outside or
 *  opening another filter closes it; the results change as values are ticked. */
export function FilterBar({ facets, toggle, children }: { facets: Facet[]; toggle: (key: string, value: string) => void; children?: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      bar.current?.querySelector<HTMLElement>(`[aria-controls="${id}-${open}"]`)?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, id]);
  return (
    <div ref={bar} className="relative flex flex-wrap items-center gap-x-3 gap-y-2" onBlur={(e) => {
      // Focus moving on from the open list (to another filter, or out of the bar) closes it.
      const to = e.relatedTarget as HTMLElement | null;
      if (open && to && !document.getElementById(`${id}-${open}`)?.contains(to) && to.getAttribute("aria-controls") !== `${id}-${open}`) setOpen(null);
    }}>
      <p className="label mr-1 text-mute">Filter by</p>
      {facets.map((f) => {
        const isOpen = open === f.key, wide = f.options.length > 8;
        // A short list opens under its button; a long one (colours) opens from the start of the bar, so it never
        // runs past the right edge of a tablet.
        return (
          <div key={f.key} className={wide ? "" : "relative"}>
            <button type="button" className="chip gap-2" aria-expanded={isOpen} aria-controls={`${id}-${f.key}`} onClick={() => setOpen(isOpen ? null : f.key)}>
              {f.label}{f.chosen.length > 0 && <span className="count">{f.chosen.length}<span className="sr-only"> chosen</span></span>}<Chev open={isOpen} />
            </button>
            <div id={`${id}-${f.key}`} hidden={!isOpen} role="group" aria-label={f.label} className={`filter-pop ${wide ? "w-[34rem]" : "w-72"}`}>
              <Options facet={f} toggle={toggle} columns={wide} />
            </div>
          </div>
        );
      })}
      {children}
    </div>
  );
}

/** Applied filters as an overview above the results: each one a button that removes it, then "Clear all". */
/** Removing a filter takes its button away, so focus is handed on: to the tag that takes its place, or to the last
 *  one, or, when none is left, to the count line (`after`), which says what the list now shows (WCAG 2.4.3). */
export function Applied({ facets, toggle, clear, after }: { facets: Facet[]; toggle: (key: string, value: string) => void; clear: () => void; after: RefObject<HTMLElement | null> }) {
  const tags = facets.flatMap((f) => f.chosen.map((v) => ({ f, o: f.options.find((o) => o.value === v)! })).filter((x) => x.o));
  const list = useRef<HTMLUListElement>(null);
  const removed = useRef<number | null>(null);
  useEffect(() => {
    const i = removed.current;
    if (i === null) return;
    removed.current = null;
    const left = list.current?.querySelectorAll<HTMLElement>("button.tag");
    if (left?.length) left[Math.min(i, left.length - 1)].focus(); else after.current?.focus();
  }, [tags.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!tags.length) return null;
  return (
    <ul ref={list} className="flex flex-wrap items-center gap-2" aria-label="Filters applied">
      {tags.map(({ f, o }, i) => (
        <li key={f.key + o.value}>
          <button type="button" className="chip tag gap-2" onClick={() => { removed.current = i; toggle(f.key, o.value); }} aria-label={`Remove filter: ${f.label}, ${o.label}`}>
            {o.hex && <span className="h-4 w-4 rounded-[2px] border border-current" style={{ backgroundColor: o.hex }} aria-hidden="true" />}{o.label}<Cross />
          </button>
        </li>
      ))}
      <li><button type="button" className="link px-1" onClick={() => { removed.current = 0; clear(); }}>Clear all</button></li>
    </ul>
  );
}
