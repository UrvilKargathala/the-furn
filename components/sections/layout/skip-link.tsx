"use client";

export function SkipLink({
  href = "#main-content",
  children = "Skip to main content",
}: {
  href?: string;
  children?: React.ReactNode;
}) {
  return (
    <a
      href={href}
      onClick={(e) => {
        const id = href.startsWith("#") ? href.slice(1) : "";
        const target = id ? document.getElementById(id) : null;
        if (target) {
          e.preventDefault();
          target.focus({ preventScroll: false });
          target.scrollIntoView({ behavior: "auto", block: "start" });
        }
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-full focus:bg-ink focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-ivory focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-brass focus-ring"
    >
      {children}
    </a>
  );
}
