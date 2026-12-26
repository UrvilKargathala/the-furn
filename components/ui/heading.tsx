import { SplitText } from "@/components/motion";

// Section heading: one line, plus an optional muted second line
export function Heading({ text, accent, dark = false }: { text: string; accent?: string; dark?: boolean }) {
  return (
    <h2 className={`mt-5 w-full max-w-4xl break-words [overflow-wrap:anywhere] text-4xl font-semibold leading-[1.05] tracking-tight md:text-7xl ${dark ? "text-ivory" : ""}`}>
      <span className="block max-w-full"><SplitText text={text} /></span>
      {accent && <span className="block max-w-full"><SplitText text={accent} className={dark ? "text-stone" : "text-ink/55"} delay={0.15} /></span>}
    </h2>
  );
}
