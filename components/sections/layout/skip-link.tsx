"use client";
import { scrollToY } from "@/components/motion";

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
        const target = document.getElementById(href.slice(1));
        if (!target) return;
        e.preventDefault();
        // Smooth scroll also reacts to in-page links; without this it scrolls back to where it was
        e.stopPropagation();
        // Focusable only while in use: a permanent tabindex would take focus on every click on the page's text
        target.setAttribute("tabindex", "-1");
        target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
        target.focus({ preventScroll: true });
        scrollToY(target.getBoundingClientRect().top + window.scrollY);
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-full focus:bg-ink focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-ivory focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-brass focus-ring"
    >
      {children}
    </a>
  );
}
