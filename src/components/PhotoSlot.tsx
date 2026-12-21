import type { ReactNode } from "react";

/** A small, designed space for a workshop photograph that has not been taken yet: stone ground, crop marks at the
 *  corners, a line drawing of the set-up in the site's flat hand, a short tag and one line saying exactly what will
 *  be shot. Never an empty box. Set beside text, never as a half-page panel; at most one per page (two on the site
 *  in all). Replace with an <img> when the client's photos arrive. */
const INK = "#1b1916", PAPER = "#f3eee4", ORANGE = "#f4651f", LINE = "#cfc6b4";
const S = { stroke: INK, strokeWidth: 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** One folded polo seen from above: the folded body, the collar and the placket with its buttons. */
const Folded = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="58" height="64" rx="2" fill={PAPER} {...S} />
    <path d="M17 0 L29 15 L41 0" fill="none" {...S} />
    <path d="M17 0 L22 13 L29 15 L36 13 L41 0" fill={PAPER} {...S} />
    <path d="M29 15 V34" fill="none" {...S} />
    <circle cx="29" cy="21" r="1.1" fill={INK} /><circle cx="29" cy="28" r="1.1" fill={INK} />
    <path d="M6 56 H52" fill="none" stroke={LINE} strokeWidth="1.2" strokeDasharray="3 2.5" strokeLinecap="round" />
  </g>
);

const ART: Record<"machine" | "boxes", ReactNode> = {
  // The embroidery hoop from above: cloth held taut in the ring, a crest half stitched, the needle over it.
  machine: (
    <>
      <circle cx="100" cy="62" r="50" fill={PAPER} {...S} />
      <circle cx="100" cy="62" r="43" fill={PAPER} {...S} />
      <rect x="92" y="5" width="16" height="9" rx="1.5" fill={PAPER} {...S} />
      <path d="M78 40 H122 V66 C122 80 112 88 100 93 C88 88 78 80 78 66 Z" fill={PAPER} {...S} />
      <clipPath id="slot-crest"><path d="M78 40 H122 V66 C122 80 112 88 100 93 C88 88 78 80 78 66 Z" /></clipPath>
      <g clipPath="url(#slot-crest)" stroke={ORANGE} strokeWidth="2.2" strokeLinecap="round">
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M76 ${43 + i * 5} L101 ${40 + i * 5}`} />)}
      </g>
      <path d="M78 40 H122 V66 C122 80 112 88 100 93 C88 88 78 80 78 66 Z" fill="none" {...S} />
      <path d="M101 16 V64" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M101 64 L101 70" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M103 28 C120 26 132 34 140 22 C146 13 158 14 170 18" fill="none" stroke={ORANGE} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="5 4" />
    </>
  ),
  // An open box from above with two polos folded side by side, and the label on its flap.
  boxes: (
    <>
      <path d="M22 22 H178 L190 8 H10 Z" fill={PAPER} {...S} />
      <path d="M22 106 H178 L190 118 H10 Z" fill={PAPER} {...S} />
      <rect x="22" y="22" width="156" height="84" fill={LINE} {...S} />
      <Folded x={36} y={32} /><Folded x={106} y={32} />
      <rect x="84" y="109" width="32" height="6" fill={ORANGE} stroke={INK} strokeWidth="1" />
    </>
  ),
};

export function PhotoSlot({ shows, art, className = "" }: { shows: string; art: keyof typeof ART; className?: string }) {
  const mark = "absolute h-3 w-3 border-ink";
  return (
    <figure className={`relative flex w-full max-w-[20rem] flex-col gap-3 overflow-hidden rounded-xs bg-stone p-5 text-ink ${className}`}>
      <span aria-hidden="true" className={`${mark} left-2.5 top-2.5 border-l-2 border-t-2`} />
      <span aria-hidden="true" className={`${mark} right-2.5 top-2.5 border-r-2 border-t-2`} />
      <span aria-hidden="true" className={`${mark} bottom-2.5 left-2.5 border-b-2 border-l-2`} />
      <span aria-hidden="true" className={`${mark} bottom-2.5 right-2.5 border-b-2 border-r-2`} />
      <svg viewBox="0 0 200 126" aria-hidden="true" className="mx-auto mt-2 w-full max-w-[13.5rem]">{ART[art]}</svg>
      <figcaption className="flex flex-col gap-1"><span className="font-semibold">Photo to come</span><span>{shows}</span></figcaption>
    </figure>
  );
}
