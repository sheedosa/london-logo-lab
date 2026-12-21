import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/** A sheet over the page (the garment filters on a phone), built the way the header menu works:
 *  opening adds a history entry for the same page (`state[key]`), so the phone's Back closes it; Escape closes it;
 *  Tab stays inside it; the page behind is locked on <html>; focus goes back to the button that opened it.
 *  With `keepSearch`, choices made in the address while it was open (filters) are kept when Back closes it.
 *  `until` is a media query at which the sheet's layout no longer exists (a phone turned on its side, a wider
 *  window): when it starts to match, the sheet closes, so the page is never left locked behind nothing (v11). */
export function useSheet(key: string, { keepSearch = false, until = "" } = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const search = useRef(location.search);
  const inHistory = Boolean((location.state as Record<string, unknown> | null)?.[key]);
  if (open && inHistory) search.current = location.search;

  // Back (or a close that went back) leaves the entry: close, put the filters chosen meanwhile back in the address.
  useEffect(() => {
    if (inHistory || !open) return;
    setOpen(false);
    if (keepSearch && search.current !== location.search) navigate({ pathname: location.pathname, search: search.current }, { replace: true, preventScrollReset: true });
    opener.current?.focus();
  }, [inHistory]); // eslint-disable-line react-hooks/exhaustive-deps

  const show = (e?: { currentTarget: HTMLElement }) => {
    opener.current = e?.currentTarget ?? (document.activeElement as HTMLElement | null);
    search.current = location.search;
    setOpen(true);
    navigate(location.pathname + location.search, { state: { [key]: true }, preventScrollReset: true });
  };
  const hide = () => {
    if (inHistory) navigate(-1);
    else { setOpen(false); opener.current?.focus(); }
  };

  useEffect(() => { if (open) panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(); }, [open]);
  useEffect(() => {
    if (!open || !until) return;
    const mq = window.matchMedia(until);
    const check = () => { if (mq.matches) hide(); };
    check();
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, [open, inHistory, until]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const el = panel.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); hide(); return; }
      if (e.key !== "Tab" || !el) return;
      const stops = [...el.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled)")].filter((x) => x.offsetParent !== null);
      if (!stops.length) return;
      const first = stops[0], last = stops[stops.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || !el.contains(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !el.contains(at))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("locked");
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("locked"); };
  }, [open, inHistory]); // eslint-disable-line react-hooks/exhaustive-deps

  return { open, show, hide, panel, state: location.state };
}
