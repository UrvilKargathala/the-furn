"use client";
import { RollText, motion, ease } from "@/components/motion";
import { Button } from "@/components/ui";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { budgets, enquiryTypes, supplyTypes, CONTACT } from "../content/site";
import { track } from "../analytics";

type Option = { v: string; t: string; hint?: string };

// Styled dropdown that still submits a plain value (opens on click, closes on outside click or Escape)
export function Select({ id: idProp, name, label, value, onChange, options, placeholder, error, required, search, disabled, loading }: {
  id?: string; name?: string; label: string; value: string; onChange: (v: string) => void; options: Option[]; placeholder: string; error?: string; required?: boolean; search?: boolean; disabled?: boolean; loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const uid = useId();
  const triggerId = idProp ?? name ?? `${uid}-trigger`;
  const labelId = `${uid}-label`, valueId = `${uid}-value`, listId = `${uid}-list`, errorId = `${triggerId}-error`, optId = (i: number) => `${uid}-opt-${i}`;
  const current = options.find((o) => o.v === value);
  // Long lists (cities) are searchable; only the first matches are drawn to keep it fast
  const filtered = q ? options.filter((o) => o.t.toLowerCase().includes(q.toLowerCase())) : options;
  const shown = filtered.slice(0, 150);
  const searchStatus = !search || !open || !q.trim()
    ? ""
    : filtered.length === 0
      ? "No matching options"
      : filtered.length > shown.length
        ? `Showing ${shown.length} of ${filtered.length} matching options`
        : `${filtered.length} ${filtered.length === 1 ? "option" : "options"} available`;

  const openList = () => {
    if (disabled) return;
    setQ(""); setOpen(true);
    setActive(Math.max(0, options.slice(0, 150).findIndex((o) => o.v === value)));
  };
  const close = (refocus = true) => { setOpen(false); if (refocus) button.current?.focus(); };
  const pick = (o: Option | undefined) => { if (!o) return; onChange(o.v); close(); };

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  // Without a search box, keyboard focus moves into the list so arrow keys work straight away
  useEffect(() => { if (open && !search) list.current?.focus(); }, [open, search]);
  // Keep the highlighted option in view
  useEffect(() => { if (open) document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" }); }, [open, active]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openList(); }
      return;
    }
    const last = shown.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(last); }
    else if (e.key === "Enter" || (e.key === " " && !search)) { e.preventDefault(); pick(shown[active]); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") close(false);
    else if (!search && e.key.length === 1) {
      // Type-ahead: jump to the first option starting with the typed letter
      const i = shown.findIndex((o) => o.t.toLowerCase().startsWith(e.key.toLowerCase()));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <div ref={ref} className="relative" onKeyDown={onKeyDown}>
      <label id={labelId} htmlFor={triggerId} className="text-sm text-ink/65">{label}{required && <><span className="text-brass-deep" aria-hidden="true"> *</span><span className="sr-only"> (required)</span></>}</label>
      <button ref={button} id={triggerId} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-labelledby={`${labelId} ${valueId}`} aria-describedby={error ? errorId : undefined}
        aria-required={required || undefined} aria-invalid={error ? true : undefined}
        onClick={() => (open ? close() : openList())} disabled={disabled}
        className={`mt-2 flex w-full items-center justify-between gap-4 border-b py-3 text-left text-lg transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brass ${error ? "border-red-600" : open ? "border-ink" : "border-border-control hover:border-ink"} ${disabled ? "cursor-not-allowed opacity-45" : ""}`}>
        <span id={valueId} className={current ? "" : "text-ink/65"}>{loading ? "Loading..." : current ? current.t : placeholder}</span>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`}><path d="M2 5l5 5 5-5" stroke="currentColor" strokeWidth="1.6" /></svg>
      </button>
      {search && <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{searchStatus}</p>}
      <AnimatePresence>
        {open && (
          <motion.div data-lenis-prevent initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease }}
            className="absolute inset-x-0 z-20 mt-2 rounded-2xl border border-ink/10 bg-ivory p-2 shadow-2xl">
            {search && (
              <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} placeholder="Type to search" aria-label={`Search ${label}`}
                role="combobox" aria-expanded aria-controls={listId} aria-autocomplete="list" aria-activedescendant={shown[active] ? optId(active) : undefined}
                className="mb-2 w-full rounded-xl border border-border-control bg-transparent px-4 py-2.5 text-base outline-none focus:border-ink focus:ring-1 focus:ring-ink" />
            )}
            <ul ref={list} id={listId} role="listbox" aria-labelledby={labelId} tabIndex={-1}
              aria-activedescendant={!search && shown[active] ? optId(active) : undefined}
              className="max-h-72 overflow-y-auto overscroll-contain outline-none">
              {shown.length === 0 && <li role="presentation" className="px-4 py-3 text-sm text-ink/65">No match</li>}
              {shown.map((o, i) => (
                <li key={o.v} id={optId(i)} role="option" aria-selected={o.v === value}
                  onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}
                  className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl px-4 py-3 transition-colors ${i === active ? "bg-sand" : ""} ${o.v === value ? "font-semibold" : ""}`}>
                  <span>{o.t}</span>{o.hint && <span className="text-xs tracking-wider text-ink/65 uppercase">{o.hint}</span>}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
      {error && <p id={errorId} className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function Field({ label, name, value, onChange, error, type = "text", required, autoComplete, multiline }: {
  label: string; name: string; value: string; onChange: (v: string) => void; error?: string; type?: string; required?: boolean; autoComplete?: string; multiline?: boolean;
}) {
  const errorId = `${name}-error`;
  // Browsers show :focus-visible on text fields even for clicks and taps, so focus is a thicker underline instead of a box
  const cls = `mt-2 block w-full border-b bg-transparent py-3 text-lg outline-none transition-colors placeholder:text-ink/30 ${error ? "border-red-600 focus:shadow-[0_2px_0_0_var(--color-red-600)]" : "border-border-control hover:border-ink focus:border-ink focus:shadow-[0_2px_0_0_var(--color-ink)]"}`;
  return (
    <div>
      <label htmlFor={name} className="text-sm text-ink/65">{label}{required && <><span className="text-brass-deep" aria-hidden="true"> *</span><span className="sr-only"> (required)</span></>}</label>
      {multiline
        ? <textarea id={name} name={name} value={value} onChange={(e) => onChange(e.target.value)} rows={4} required={required} aria-required={required || undefined} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} className={`${cls} resize-none`} />
        : <input id={name} name={name} type={type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required={required} aria-required={required || undefined} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} className={cls} />}
      {error && <p id={errorId} className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export const OTHER = "__other__";
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const TURNSTILE_SCRIPT_ID = "cf-turnstile-script";

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: "light" | "dark" | "auto";
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

function formatRetryWait(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "a few minutes";
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const mins = Math.ceil(seconds / 60);
  return `about ${mins} minute${mins === 1 ? "" : "s"}`;
}

// "firm" is the vendor's company name; "company" is the hidden spam trap, so it can't be reused
export const empty = { kind: "client", name: "", phone: "", email: "", state: "", city: "", cityOther: "", type: "", budget: "", message: "", company: "", firm: "", supplies: "", gst: "", website: "" };

const FIELD_ORDER = [
  "name", "phone", "state", "city", "cityOther", "email",
  "firm", "supplies", "gst", "website",
  "type", "budget", "message",
] as const;

const ENQUIRY_KINDS = [
  ["client", "I want furniture / interiors"],
  ["vendor", "I'm a vendor / supplier"],
] as const;

export function Form() {
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validationSummary, setValidationSummary] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorFocusRequest, setErrorFocusRequest] = useState<{ field: string; seq: number } | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "fail" | "rate_limited">("idle");
  const [retryAfter, setRetryAfter] = useState<number | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileError, setTurnstileError] = useState("");
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const doneHeadingRef = useRef<HTMLHeadingElement>(null);
  const [states, setStates] = useState<Option[]>([]);
  const [cities, setCities] = useState<Option[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [statesFailed, setStatesFailed] = useState(false);
  const cityRequest = useRef(0);
  const vendor = f.kind === "vendor";
  // Typed by hand when the city isn't listed, or when the lists could not load
  const city = statesFailed || f.city === OTHER ? f.cityOther : f.city;

  const resetTurnstile = useCallback(() => {
    setTurnstileToken("");
    if (turnstileWidgetIdRef.current && window.turnstile) {
      try { window.turnstile.reset(turnstileWidgetIdRef.current); } catch { /* ignore */ }
    }
  }, []);

  const isDone = state === "done";

  // Load and render Cloudflare Turnstile when NEXT_PUBLIC_TURNSTILE_SITE_KEY is configured
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || isDone) return;
    let cancelled = false;

    const mountWidget = () => {
      if (cancelled || !turnstileContainerRef.current || !window.turnstile || turnstileWidgetIdRef.current) return;
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: "light",
        callback: (token: string) => {
          setTurnstileToken(token);
          setTurnstileError("");
        },
        "expired-callback": () => {
          setTurnstileToken("");
          setTurnstileError("Verification expired. Please complete the check again.");
        },
        "error-callback": () => {
          setTurnstileToken("");
          setTurnstileError("Verification couldn't load. Please refresh or contact us on WhatsApp.");
        },
      });
    };

    if (window.turnstile) {
      mountWidget();
    } else {
      let script = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = TURNSTILE_SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", mountWidget);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", mountWidget);
        if (turnstileWidgetIdRef.current && window.turnstile) {
          try { window.turnstile.remove(turnstileWidgetIdRef.current); } catch { /* ignore */ }
          turnstileWidgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (turnstileWidgetIdRef.current && window.turnstile) {
        try { window.turnstile.remove(turnstileWidgetIdRef.current); } catch { /* ignore */ }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [isDone]);

  // Only state setters and a ref inside, so it never changes (safe to list in the effect below)
  const pickState = useCallback((code: string, preset = "") => {
    setF((p) => ({ ...p, state: code, city: "", cityOther: "" }));
    setErrors((e) => ({ ...e, state: "", city: "" }));
    setCities([]); setLoadingCities(true);
    // Answers can arrive out of order: only the last state picked may fill the list
    const request = ++cityRequest.current;
    fetch(`/api/geo?state=${code}`).then((r) => r.json()).then((d: { cities: string[] }) => {
      if (request !== cityRequest.current) return;
      setCities(d.cities.map((c) => ({ v: c, t: c })));
      if (preset && d.cities.includes(preset)) setF((p) => (p.state === code && !p.city ? { ...p, city: preset } : p));
    }).catch(() => {}).finally(() => { if (request === cityRequest.current) setLoadingCities(false); });
  }, []);
  // /contact?type=vendor opens the form with "Vendor / supplier" already picked
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("type") === "vendor";
    Promise.resolve().then(() => { if (fromLink) setF((p) => ({ ...p, kind: "vendor" })); });
    fetch("/api/geo").then((r) => r.json()).then((d: { states: { code: string; name: string }[] }) => {
      setStates(d.states.map((s) => ({ v: s.code, t: s.name })));
      // Most enquiries are local: start with Gujarat / Surat filled in (both can be changed)
      const gj = d.states.find((s) => s.name === "Gujarat");
      if (gj) pickState(gj.code, "Surat");
    }).catch(() => setStatesFailed(true));
  }, [pickState]);
  useEffect(() => {
    if (!errorFocusRequest) return;
    document.getElementById(errorFocusRequest.field)?.focus();
  }, [errorFocusRequest]);

  useEffect(() => {
    if (state === "done") {
      doneHeadingRef.current?.focus();
    }
  }, [state]);

  const set = (k: keyof typeof empty) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    if (errors[k]) {
      setErrors((e) => ({ ...e, [k]: "" }));
      if (Object.entries(errors).every(([ek, ev]) => ek === k || !ev)) {
        setValidationSummary("");
      }
    }
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setTurnstileError("Please complete the verification check before sending.");
      return;
    }
    setTurnstileError("");
    setValidationSummary("");
    setRetryAfter(null);
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...f,
          state: states.find((s) => s.v === f.state)?.t ?? "",
          city,
          pageUrl: window.location.href,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      const firstName = f.name.trim().split(/\s+/)[0] || "there";
      if (res.ok && vendor) {
        resetTurnstile();
        setErrors({});
        setStatusMessage(`Thank you, ${firstName}. Your vendor enquiry has been sent.`);
        setState("done");
        track("vendor_enquiry", { form: "contact", supplies: f.supplies, page_path: window.location.pathname });
        return;
      }
      if (res.ok) {
        resetTurnstile();
        setErrors({});
        setStatusMessage(`Thank you, ${firstName}. Your enquiry has been sent.`);
        setState("done");
        track("generate_lead", { method: "form", form: "contact", service: f.type, city, page_path: window.location.pathname, page_location: window.location.href });
        return;
      }
      resetTurnstile();
      if (res.status === 429) {
        const headerRetry = Number(res.headers.get("Retry-After"));
        const bodyRetry = typeof data.retryAfter === "number" ? data.retryAfter : NaN;
        const waitSeconds = Number.isFinite(headerRetry) && headerRetry > 0 ? headerRetry : Number.isFinite(bodyRetry) && bodyRetry > 0 ? bodyRetry : null;
        setRetryAfter(waitSeconds);
        setState("rate_limited");
        return;
      }
      if ((res.status === 400 || res.status === 403) && (data.error === "bot_verification_required" || data.error === "bot_verification_failed")) {
        setTurnstileError("Verification failed or expired. Please complete the check and try again.");
        setState("idle");
        return;
      }
      if (res.status === 422 && data.errors) {
        const nextErrors = data.errors as Record<string, string>;
        const errorKeys = Object.keys(nextErrors).filter((k) => Boolean(nextErrors[k]));
        const firstInvalid = FIELD_ORDER.find((k) => errorKeys.includes(k)) ?? errorKeys[0];
        setErrors(nextErrors);
        setValidationSummary(
          `Please fix ${errorKeys.length} ${errorKeys.length === 1 ? "error" : "errors"} below before sending your enquiry.`
        );
        if (firstInvalid) {
          setErrorFocusRequest((prev) => ({ field: firstInvalid, seq: (prev?.seq ?? 0) + 1 }));
        }
        setState("idle");
        return;
      }
      setState("fail");
    } catch {
      resetTurnstile();
      setState("fail");
    }
  }

  const tier = budgets.find((b) => b.v === f.budget)?.tier;
  const where = `City: ${city}, ${states.find((s) => s.v === f.state)?.t ?? ""}`;
  const mailto = `mailto:${CONTACT.email}?subject=${encodeURIComponent(vendor ? `Vendor enquiry from ${f.firm || f.name || "website"}` : `New enquiry from ${f.name || "website"}`)}&body=${encodeURIComponent(
    (vendor
      ? [`Company: ${f.firm}`, `Supplies: ${f.supplies}`, `GST: ${f.gst}`, `Website: ${f.website}`, `Name: ${f.name}`, `Phone: ${f.phone}`, `Email: ${f.email}`, where, "", f.message]
      : [`Name: ${f.name}`, `Phone: ${f.phone}`, `Email: ${f.email}`, where, `Looking for: ${f.type}`, `Budget: ${budgets.find((b) => b.v === f.budget)?.t ?? ""}`, "", f.message]).join("\n"))}`;

  return (
    <div>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">{statusMessage}</div>
      {state === "done" ? (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className=" bg-ink p-8 text-ivory md:p-12">
          <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-brass text-2xl text-ink">✓</span>
          <h2 ref={doneHeadingRef} tabIndex={-1} className="mt-8 text-4xl font-semibold tracking-tight outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brass md:text-5xl">Thank you, {f.name.split(" ")[0]}.</h2>
          {vendor
            ? <p className="mt-4 max-w-md text-ivory/75">Our purchase team will review your details and get back to you if there&apos;s a fit for our projects.</p>
            : <p className="mt-4 max-w-md text-ivory/75">{`Thank you. We will call you shortly. You are always welcome to visit our studio: ${CONTACT.hours}. ${CONTACT.phone.label}.`}</p>}
          {!vendor && <Button href={CONTACT.whatsapp} variant="brass" className="mt-8">Prefer WhatsApp? Message us now</Button>}
          <br />
          <button onClick={() => { setF({ ...empty, kind: f.kind }); setErrors({}); setValidationSummary(""); setStatusMessage(""); setState("idle"); const gj = states.find((s) => s.t === "Gujarat"); if (gj) pickState(gj.v, "Surat"); }} className="group mt-8 text-sm font-semibold underline underline-offset-4"><RollText>Send another enquiry</RollText></button>
        </motion.div>
      ) : (
        <form onSubmit={submit} noValidate className="grid gap-8">
          <div role="alert" aria-live="assertive" aria-atomic="true" className={validationSummary ? "border-l-2 border-red-600 bg-sand p-4 text-sm font-medium text-red-700" : "sr-only"}>
            {validationSummary}
          </div>
          <div role="radiogroup" aria-label="Who are you?" className="flex flex-wrap gap-3">
            {ENQUIRY_KINDS.map(([k, t], idx) => (
              <button
                key={k}
                ref={(el) => { radioRefs.current[idx] = el; }}
                type="button"
                role="radio"
                aria-checked={f.kind === k}
                tabIndex={f.kind === k ? 0 : -1}
                onClick={() => { setF((p) => ({ ...p, kind: k })); setErrors({}); setValidationSummary(""); }}
                onKeyDown={(e) => {
                  if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
                  e.preventDefault();
                  const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
                  const nextIdx = (idx + dir + ENQUIRY_KINDS.length) % ENQUIRY_KINDS.length;
                  const [nextKind] = ENQUIRY_KINDS[nextIdx];
                  setF((p) => ({ ...p, kind: nextKind }));
                  setErrors({});
                  setValidationSummary("");
                  radioRefs.current[nextIdx]?.focus();
                }}
                className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors ${f.kind === k ? "border-ink bg-ink text-ivory" : "border-border-control hover:border-ink"}`}
              >{t}</button>
            ))}
          </div>
          <fieldset className="grid gap-8">
            <legend className="mb-2 flex items-center gap-3 text-sm font-semibold tracking-[0.2em] text-ink/65 uppercase"><span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-xs tracking-normal text-ivory">1</span>About you</legend>
            <div className="grid gap-8 md:grid-cols-2">
              <Field label="Full name" name="name" value={f.name} onChange={set("name")} error={errors.name} required autoComplete="name" />
              <Field label="Phone" name="phone" type="tel" value={f.phone} onChange={set("phone")} error={errors.phone} required autoComplete="tel" />
              {statesFailed ? <Field label="City (optional)" name="cityOther" value={f.cityOther} onChange={set("cityOther")} autoComplete="address-level2" /> : <>
              <Select name="state" label="State (optional)" search value={f.state} onChange={(v) => pickState(v)} placeholder="Select your state" options={states} error={errors.state} loading={states.length === 0} />
              <Select name="city" label="City (optional)" search value={f.city} onChange={set("city")} placeholder={f.state ? "Select your city" : "Choose a state first"} error={errors.city}
                disabled={!f.state || loadingCities} loading={loadingCities} options={[...cities, { v: OTHER, t: "My city isn't listed" }]} />
              {f.city === OTHER && <Field label="Your city" name="cityOther" value={f.cityOther} onChange={set("cityOther")} autoComplete="address-level2" />}
              </>}
              <Field label="Email (optional)" name="email" type="email" value={f.email} onChange={set("email")} error={errors.email} autoComplete="email" />
            </div>
          </fieldset>
          {vendor ? (
          <fieldset className="mt-4 grid gap-8">
            <legend className="mb-2 flex items-center gap-3 text-sm font-semibold tracking-[0.2em] text-ink/65 uppercase"><span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-xs tracking-normal text-ivory">2</span>About your business</legend>
            <div className="grid gap-8 md:grid-cols-2">
              <Field label="Company name" name="firm" value={f.firm} onChange={set("firm")} error={errors.firm} required autoComplete="organization" />
              <Select name="supplies" label="What do you supply?" required value={f.supplies} onChange={set("supplies")} placeholder="Select a category" options={supplyTypes.map((t) => ({ v: t, t }))} error={errors.supplies} />
              <Field label="GST number (optional)" name="gst" value={f.gst} onChange={set("gst")} error={errors.gst} />
              <Field label="Website or catalogue link (optional)" name="website" type="url" value={f.website} onChange={set("website")} error={errors.website} autoComplete="url" />
            </div>
            <Field label="Tell us about your products (optional)" name="message" value={f.message} onChange={set("message")} multiline />
          </fieldset>
          ) : (
          <fieldset className="mt-4 grid gap-8">
            <legend className="mb-2 flex items-center gap-3 text-sm font-semibold tracking-[0.2em] text-ink/65 uppercase"><span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-xs tracking-normal text-ivory">2</span>About your project</legend>
            <div className="grid gap-8 md:grid-cols-2">
              <Select name="type" label="What are you looking for?" value={f.type} onChange={set("type")} placeholder="Select a service" options={enquiryTypes.map((t) => ({ v: t, t }))} error={errors.type} />
              <Select name="budget" label="Your budget (optional)" value={f.budget} onChange={set("budget")} placeholder="Select a budget range" error={errors.budget}
                options={budgets.map((b) => ({ v: b.v, t: b.t, hint: b.tier }))} />
            </div>
            <Field label="Tell us about your space (optional)" name="message" value={f.message} onChange={set("message")} multiline />
          </fieldset>
          )}
          {/* Honeypot: hidden from people, bots fill it in */}
          <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.company} onChange={(e) => set("company")(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          {TURNSTILE_SITE_KEY && (
            <div>
              <div ref={turnstileContainerRef} />
              {turnstileError && <p role="alert" className="mt-2 text-sm text-red-700">{turnstileError}</p>}
            </div>
          )}
          {!TURNSTILE_SITE_KEY && turnstileError && (
            <p role="alert" className="text-sm text-red-700">{turnstileError}</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-6">
            <p className="max-w-xs text-sm text-ink/65">{!vendor && tier ? <>Enquiry category: <strong className="font-semibold text-ink">{tier}</strong>. </> : null}</p>
            <Button type="submit" disabled={state === "sending"} arrow className="disabled:opacity-60">{state === "sending" ? "Sending..." : "Send enquiry"}</Button>
          </div>
          {state === "rate_limited" && (
            <div role="alert" className="bg-sand p-5 text-sm">
              <p className="font-semibold text-ink">Too many enquiries sent in a short time.</p>
              <p className="mt-1">Please wait {formatRetryWait(retryAfter)} before trying again, or reach us directly on WhatsApp or by <a href={mailto} className="font-semibold underline underline-offset-4">email</a>.</p>
              <Button href={CONTACT.whatsapp} className="mt-4">Message us on WhatsApp</Button>
            </div>
          )}
          {state === "fail" && (
            <div role="alert" className="bg-sand p-5 text-sm">
              <p>We couldn&apos;t send that just now. Message us on WhatsApp, or <a href={mailto} className="font-semibold underline underline-offset-4">email us directly</a> and we&apos;ll reply the same day.</p>
              <Button href={CONTACT.whatsapp} className="mt-4">Message us on WhatsApp</Button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}

// Button that smooth-scrolls to an element on the page (used by the hero's "Fill the form")
export function JumpTo({ target, className, children }: { target: string; className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={className}
      onClick={() => {
        const el = document.getElementById(target);
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.focus({ preventScroll: true });
      }}>
      {children}
    </button>
  );
}
