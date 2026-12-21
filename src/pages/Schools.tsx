import { Link } from "react-router-dom";
import { Seo, breadcrumbs } from "../components/Seo";
import { Crumbs } from "../components/Crumbs";
import { Garment } from "../components/Garment";
import { Nb } from "../components/Nb";
import { TitleRule } from "../components/Icons";
import { VLink } from "../components/VLink";
import { store } from "../lib/store";
import { Steps } from "../components/Steps";
import { useQuote } from "../lib/quote";
import { SITE } from "../data/site";

// Only what the client has confirmed is stated. Saved specs, proofs, sizing days and bagging are still to confirm
// (SITE.toConfirm), so each is either left out or shown as a labelled line.
const ORDER = [
  { t: "Agree the spec", d: "Garments, colours, your crest, where names and numbers go." },
  { t: "Collect sizes", d: "Send us a size list. Sizing days: [SIZING DAY TERMS]." },
  { t: "We make it", d: `Ready ${SITE.turnaround}. Bagging by name or by class: [BAGGING OPTION].` },
];

export function Schools() {
  const { update } = useQuote();
  const schoolwear = SITE.family.find((f) => /schoolwear/i.test(f.name));
  // Illustrations: named from the data while the owner lists the garment, still drawn if it is renamed or removed.
  const polo = store.drawn("classic-polo", "polo", "Polo"), tee = store.drawn("heavy-tee", "tee", "T-shirt"), hoodie = store.drawn("pullover-hoodie", "hoodie", "Hoodie"), softshell = store.drawn("softshell-jacket", "softshell", "Softshell jacket");
  // The hero button opens the ticket on a hoodie if the range has one; otherwise on whatever the ticket holds.
  const clubHoodie = store.garments().find((g) => g.handle === "pullover-hoodie") ?? store.garments().find((g) => g.kind === "hoodie");
  return (
    <>
      <Seo title="Schools and clubs: PE and team kit" path="/schools-and-clubs" description="Crested PE kit, team kit with names and numbers, club and leavers' hoodies for schools and sports clubs, from our workshop in Tooting. Ready within 7 days."
        jsonLd={[breadcrumbs([{ name: "Home", path: "/" }, { name: "Schools & clubs", path: "/schools-and-clubs" }]), { "@context": "https://schema.org", "@type": "Service", name: "School and club kit", serviceType: "Embroidered and printed kit for schools and clubs", provider: { "@type": "LocalBusiness", name: SITE.name }, areaServed: "London" }]} />

      <section className="on-orange overflow-hidden bg-orange">
        <div className="wrap grid items-end gap-x-10 gap-y-6 pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:pt-8">
          <div className="flex flex-col gap-5 pb-10 lg:pb-16">
            <Crumbs trail={[{ to: "/", label: "Home" }]} here="Schools & clubs" className="text-ink" />
            <h1 className="max-w-[11em]">Kit for schools and sports clubs.</h1>
            <TitleRule />
            <p className="t-lede">PE kit, team kit, club and leavers' hoodies. Named and numbered, from {SITE.minimumOrder}, ready {SITE.turnaround}. Lost a shirt mid-season? We'll make you one.</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <VLink to="/quote" onClick={() => update(clubHoodie ? { garment: clubHoodie.handle, positions: ["left-chest", "back"], qty: 25 } : { qty: 25 })} className="btn btn-ink">{clubHoodie ? "Quote a club hoodie" : "Build a quote"}</VLink>
              <span className="flex gap-x-6 whitespace-nowrap"><Link to="#schools" className="link">For schools</Link><Link to="#clubs" className="link">For clubs</Link></span>
            </div>
          </div>
          <div className="-mb-6 grid grid-cols-3 items-end md:-mb-10">
            {([polo, tee, hoodie] as const).map((g, i) => <Garment key={i} kind={g.kind} colour={["#1f4a36", "#f2f1ec", "#1e2a44"][i]} positions={[i === 1 ? "back" : "left-chest"]} view={i === 1 ? "back" : "front"} logo={i === 1 ? { kind: "text", text: "PATEL 10" } : null} title={g.title} className="w-full" />)}
          </div>
        </div>
      </section>

      {/* Schools: the PE polo front and back, large, with the other school jobs as ruled lines beside it */}
      <section id="schools" className="wrap band scroll-mt-24 grid gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:items-center lg:gap-x-20">
        <div className="grid grid-cols-2 gap-3 rounded-xs bg-stone p-4 sm:p-8">
          <Garment kind={polo.kind} colour="#1f4a36" positions={["left-chest"]} title={`${polo.title} for PE kit, front with crest`} className="w-full" />
          <Garment kind={polo.kind} colour="#1f4a36" positions={["back"]} view="back" logo={{ kind: "text", text: "YOUR SCHOOL" }} title={`${polo.title} for PE kit, back with the school name`} className="w-full" />
        </div>
        <div>
          <h2>For schools</h2>
          <dl className="mt-6 border-t-2 border-ink">
            {[["PE kit", "A crested polo for every child, with the school name on the back if you like."], ["Leavers' hoodies", "Every name on the back."], ["Trips and events", "Hi-vis for the coach, caps for sports day."]].map(([t, d]) => (
              <div key={t} className="border-b border-ink py-4"><dt className="t-sub">{t}</dt><dd className="mt-1 text-mute">{d}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      {/* Clubs: a stone bench, the shirt back with name and number leading, the rest of the kit bag as a row */}
      <section id="clubs" className="scroll-mt-24 bg-stone">
        <div className="wrap band grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-x-20">
          <div className="flex flex-col gap-4">
            <h2>For sports clubs</h2>
            <p className="t-lede">Names and numbers on the back, initials on the sleeve, a sponsor if you have one. A squad list in a spreadsheet is fine.</p>
            <dl className="mt-2 border-t-2 border-ink">
              {[["Club hoodies", "Crest on the chest, names on the back."], ["Coaches and staff", "Softshells and fleeces for the touchline and the gate."]].map(([t, d]) => (
                <div key={t} className="border-b border-ink py-4"><dt className="t-sub">{t}</dt><dd className="mt-1 text-mute">{d}</dd></div>
              ))}
            </dl>
          </div>
          <div className="grid grid-cols-4 items-end gap-2 sm:gap-3">
            <div className="col-span-2 rounded-xs bg-paper p-3 sm:p-5"><Garment kind={tee.kind} colour="#b4262a" positions={["back"]} view="back" logo={{ kind: "text", text: "SMITH 9" }} title={`${tee.title} for team kit, back with SMITH 9`} className="w-full" /></div>
            <div className="rounded-xs bg-paper p-2 sm:p-3"><Garment kind={hoodie.kind} colour="#1e2a44" positions={["left-chest"]} title={`${hoodie.title} for club hoodies`} className="w-full" /></div>
            <div className="rounded-xs bg-paper p-2 sm:p-3"><Garment kind={softshell.kind} colour="#1f1d1b" positions={["left-chest"]} title={`${softshell.title} for coaches and staff`} className="w-full" /></div>
          </div>
        </div>
      </section>

      {/* How an order runs: a real sequence, so it is the site's strip of steps on one thread */}
      <section className="wrap band">
        <h2>How a school or club order runs</h2>
        <Steps steps={ORDER} className="mt-8 lg:mt-10" />
      </section>

      {/* The facts as a ledger, with the uniform note beside it */}
      <section className="wrap">
        <div className="grid gap-x-12 gap-y-10 border-t-2 border-ink pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:gap-x-20">
          <div>
            <h2>The details</h2>
            <dl className="ledger mt-5 border-b border-ink">
              {[["Minimum order", SITE.minimumOrder], ["Ready", SITE.turnaround], ["Parent ordering", "[PARENT ORDER OPTION]"], ["Names", "£[NAMING CHARGE] per name"], ["Numbers", "£[NUMBERING CHARGE] per number"]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="text-mute"><Nb>{v}</Nb></dd></div>)}
            </dl>
          </div>
          {schoolwear && (
            <div className="flex flex-col gap-3">
              <h2>School uniform too?</h2>
              <p className="measure text-mute">Blazers, jumpers, ties and the rest of the school uniform are at <a href={schoolwear.url} className="underline underline-offset-4">{schoolwear.name}</a>. We do the PE and club side; together it is one supplier for the school.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
