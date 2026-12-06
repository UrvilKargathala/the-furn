// The diagonal arrow used on every link and card
export function ArrowIcon({ size = 12 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden><path d="M2 10L10 2M10 2H4M10 2V8" stroke="currentColor" strokeWidth="1.6" /></svg>;
}

// Arrow in a small ivory circle (button end-caps). Needs a `group` parent for the hover.
export function Arrow({ className = "" }: { className?: string }) {
  return (
    <span className={`arrow-dot relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-ivory text-ink transition-colors duration-500 ${className}`}>
      {/* On hover the arrow flies out to the top right and a fresh one slides in from the bottom left */}
      <span className="transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-x-[180%] group-hover:-translate-y-[180%]"><ArrowIcon /></span>
      <span aria-hidden className="absolute -translate-x-[180%] translate-y-[180%] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-x-0 group-hover:translate-y-0"><ArrowIcon /></span>
    </span>
  );
}
