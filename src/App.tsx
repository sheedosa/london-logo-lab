import { Component, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { BrowserRouter, Route, Routes, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { Header, Footer } from "./components/Layout";
import { QuoteProvider } from "./lib/quote";
import { Home } from "./pages/Home";
import { Services } from "./pages/Services";
import { Garments } from "./pages/Garments";
import { GarmentPage } from "./pages/GarmentPage";
import { QuotePage } from "./pages/QuotePage";
import { Schools } from "./pages/Schools";
import { About } from "./pages/About";
import { NotFound } from "./pages/NotFound";

// Where each history entry was scrolled to, so Back and Forward return to the same place. Kept for the visit in
// sessionStorage, so a reload (a phone often reloads a tab that was left for another app) comes back to it too.
const STORE = "logolab-scroll";
const scrolls = new Map<string, number>();
let lastY = 0; // the page's scroll position at the last scroll event
let loaded = false;
const bare = (path: string) => path.replace(/\/+$/, "") || "/";
const slot = (key: string, path: string) => `${key} ${bare(path)}`;
// A reload can lose the entry's key (the host answers "/garments/polo" with a redirect to "/garments/polo/"), so the
// place the page was left at is also kept under its path alone, for the reload that follows.
const left = (path: string) => `left ${bare(path)}`;
function load() {
  if (loaded) return;
  loaded = true;
  try { for (const [k, v] of Object.entries(JSON.parse(sessionStorage.getItem(STORE) ?? "{}") as Record<string, number>)) if (typeof v === "number") scrolls.set(k, v); } catch { /* blocked or damaged: start empty */ }
}
function keep() {
  try { sessionStorage.setItem(STORE, JSON.stringify(Object.fromEntries([...scrolls].slice(-60)))); } catch { /* blocked: this visit only */ }
}
/** How this document was opened: "reload", "back_forward" or "navigate". */
const arrival = () => (performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined)?.type ?? "navigate";

/** A new page starts at the top (at once, not as a long smooth scroll); Back, Forward and a reload return to where
 *  the visitor was; a link to an anchor lands on it; a filter or the menu leaves the page where it is.
 *  A new page also takes keyboard and screen-reader focus to its heading (or to the anchor it was opened at), so
 *  the change is announced and Tab carries on from there (WCAG 2.4.3). */
function ScrollManager() {
  const { pathname, search, hash, key, state } = useLocation();
  const type = useNavigationType();
  const navigate = useNavigate();
  const last = useRef<{ path: string; key: string } | null>(null); // the entry before this one; null on the first load
  const restore = useRef<string | null>(null); // filters to put back after stepping off a dead sheet entry
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const save = () => { lastY = window.scrollY; };
    const leave = () => { if (last.current) { scrolls.set(slot(last.current.key, last.current.path), window.scrollY); scrolls.set(left(last.current.path), window.scrollY); keep(); } };
    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", leave);
    return () => { window.removeEventListener("scroll", save); window.removeEventListener("pagehide", leave); };
  }, []);
  useLayoutEffect(() => {
    const from = last.current;
    last.current = { path: pathname, key };
    const to = (top: number) => { lastY = top; window.scrollTo({ top, behavior: "instant" }); };
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    const st = state as { menu?: boolean; filters?: boolean } | null;
    if (from === null) {
      load();
      // Reloaded with the menu or the filter sheet open: the sheet is closed now, so step off its history entry
      // (or the first Back would do nothing), keeping any filters chosen in it.
      if (st?.menu || st?.filters) { restore.current = pathname + search; navigate(-1); return; }
      const how = arrival();
      const was = how === "navigate" ? undefined : how === "reload" ? scrolls.get(left(pathname)) ?? scrolls.get(slot(key, pathname)) : scrolls.get(slot(key, pathname));
      if (was !== undefined) to(was); else target?.scrollIntoView({ behavior: "instant" });
      return;
    }
    if (from.key === key) return;                                                    // a second run of the same entry (dev)
    scrolls.set(slot(from.key, from.path), lastY);
    keep();
    if (restore.current) {
      const want = restore.current; restore.current = null;
      if (want !== pathname + search && want.split("?")[0] === pathname) navigate(want, { replace: true, preventScrollReset: true });
      return;
    }
    if (st?.menu || st?.filters) return;                                              // the menu or filter sheet opening on this page
    if (type === "POP") to(scrolls.get(slot(key, pathname)) ?? 0);
    // An anchor on the page you are on glides to it; an anchor on another page is simply where that page opens.
    else if (target) target.scrollIntoView({ behavior: from.path === pathname ? "auto" : "instant" });
    else if (from.path !== pathname || type === "PUSH") to(0); // a filter (replace, same page) stays put
    if (from.path !== pathname) {
      const el = (type !== "POP" && target) || document.querySelector<HTMLElement>("main h1");
      if (el) { if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }
    }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** If a page cannot be drawn (most likely a garment in the data that the pages cannot read), the visitor gets a
 *  plain message and a way on, with the header and footer still working, instead of an empty screen. */
class PageGuard extends Component<{ at: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(prev: { at: string }) { if (this.state.failed && prev.at !== this.props.at) this.setState({ failed: false }); } // another page: try again
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="wrap flex flex-col items-start gap-5 py-20 sm:py-28">
        <h1>This page did not load</h1>
        <p className="t-lede text-mute">Something on it could not be drawn. The rest of the site still works.</p>
        <div className="flex flex-wrap gap-3"><a href={import.meta.env.BASE_URL} className="btn btn-orange">Go to the home page</a><a href={`${import.meta.env.BASE_URL}garments/`} className="btn btn-ghost">See the garments</a></div>
      </section>
    );
  }
}
function Guarded({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <PageGuard at={pathname}>{children}</PageGuard>;
}

/** The site without its router, so the same tree is rendered to HTML at build time and hydrated in the browser. */
export function Shell() {
  return (
    <QuoteProvider>
      <ScrollManager />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xs focus:bg-orange focus:px-4 focus:py-3">Skip to content</a>
      <Header />
      <main id="main">
        <Guarded>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/services" element={<Services />} />
            <Route path="/garments" element={<Garments />} />
            <Route path="/garments/:handle" element={<GarmentPage />} />
            <Route path="/quote" element={<QuotePage />} />
            <Route path="/schools-and-clubs" element={<Schools />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Guarded>
      </main>
      <Footer />
    </QuoteProvider>
  );
}

export default function App() {
  return <BrowserRouter basename={import.meta.env.BASE_URL}><Shell /></BrowserRouter>;
}
