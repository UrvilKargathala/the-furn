// Replaces Next.js's built-in polyfill file (next/dist/build/polyfills/polyfill-module), see next.config.ts.
// Next's file also patches Array.at, flat, Object.hasOwn, trimStart/trimEnd and similar, which every browser
// Next supports (Chrome/Edge/Firefox 111+, Safari 16.4+) already has; Lighthouse flags that as legacy JavaScript.
// URL.canParse is the one thing those browsers can still lack (Safari 16.4-16.6), so it stays.
if (typeof URL !== "undefined" && !("canParse" in URL)) {
  URL.canParse = function (url, base) {
    try { return !!new URL(url, base); } catch { return false; }
  };
}
