import { SplitText } from "@/components/motion";
import { Label } from "@/components/ui";

// Big two-line page title (second line muted) with an optional section tag above it.
// One component so every page hero keeps the same size, spacing and animation.
export function PageHero({ label, lines, dark = false, as: Tag = "h1", large = false, delay = 0 }: {
  label?: string; lines: [string, string]; dark?: boolean; as?: "h1" | "h2"; large?: boolean; delay?: number;
}) {
  return (
    <>
      {label && <Label dark={dark}>{label}</Label>}
      <Tag className={`${label ? "mt-6" : ""} text-[13vw] leading-[0.9] font-bold tracking-[-0.04em] ${large ? "md:text-[9vw]" : "md:text-[8vw]"}`}>
        <span className="block"><SplitText text={lines[0]} delay={delay} /></span>
        <span className={`block ${dark ? "text-stone" : "text-ink/45"}`}><SplitText text={lines[1]} delay={delay + 0.2} /></span>
      </Tag>
    </>
  );
}
