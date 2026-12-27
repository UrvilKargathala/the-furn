"use client";
import { motion, ease } from "@/components/motion";

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface FilterGroupProps {
  label: string;
  options: readonly FilterOption[];
  value: string;
  onChange: (value: string) => void;
  statusMessage: string;
  layoutId?: string;
  className?: string;
}

export function FilterGroup({
  label,
  options,
  value,
  onChange,
  statusMessage,
  layoutId = "filter-active-pill",
  className = "",
}: FilterGroupProps) {
  return (
    <>
      {/* The space above (-mt-2 py-2) keeps the keyboard outline from being cut off by the sideways scroll */}
      <div
        role="group"
        aria-label={label}
        data-lenis-prevent
        className={`-mx-5 -mt-2 flex gap-2 overflow-x-auto px-5 py-2 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 ${className}`.trim()}
      >
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={`relative shrink-0 rounded-full border px-5 py-2 text-sm font-medium transition-colors ${active ? "border-ink text-ivory" : "border-border-control hover:border-ink"}`}
            >
              {active && (
                <motion.span
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ duration: 0.5, ease }}
                />
              )}
              <span className="relative">
                {opt.label}
                {opt.count !== undefined && (
                  <>
                    {" "}
                    <span className={active ? "text-ivory/70" : "text-ink/65"}>{opt.count}</span>
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {statusMessage}
      </div>
    </>
  );
}
