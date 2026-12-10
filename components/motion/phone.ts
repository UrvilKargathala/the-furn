// Phones skip the blur and clip-path parts of an animation and jump straight to the end state;
// fade and movement still animate. Blur and clip-path can't run on the GPU, so on low-end phones they
// make the first seconds stutter (Lighthouse: "non-composited animations").
// Read once in the browser and only used inside `transition` props, never in rendered markup,
// so the server HTML and the browser's first render always match.
const isPhone = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
export const phoneSkip = isPhone ? { filter: { duration: 0 }, clipPath: { duration: 0 } } : {};
