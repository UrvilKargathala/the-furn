import Link from "next/link";
import type { ComponentProps } from "react";
import { RollText } from "@/components/motion";
import { Arrow } from "./arrow";

// Every pill button on the site. Pick a variant for the background it sits on:
//   dark          ink pill, brass sweep          (light sections, the default)
//   brass         brass pill, ivory sweep        (dark sections)
//   ivory         ivory pill, brass sweep        (over photos)
//   outline       thin ink border, ink sweep     (light sections, secondary action)
//   outline-light thin ivory border, ivory sweep (dark sections or photos, secondary action)
// `fill` changes the hover sweep colour when the default doesn't contrast with the section.
// Renders a Next <Link> for site paths, an <a> for #anchors, phone, mail and external links
// (external ones open in a new tab), and a <button> when there is no href.
const variants = {
  dark: { cls: "bg-ink text-ivory", fill: "brass" },
  brass: { cls: "bg-brass text-ink", fill: "ivory" },
  ivory: { cls: "bg-ivory text-ink", fill: "brass" },
  outline: { cls: "border border-[var(--border-control)]", fill: "ink" },
  "outline-light": { cls: "border border-[var(--border-control)] backdrop-blur-md", fill: "ivory" },
} as const;

type Common = {
  children: string;
  variant?: keyof typeof variants;
  size?: "sm" | "md";
  arrow?: boolean;
  fill?: "ink" | "brass" | "ivory";
  className?: string;
};
type LinkProps = Common & { href: string } & Omit<ComponentProps<"a">, keyof Common | "href">;
type ButtonProps = Common & { href?: undefined } & Omit<ComponentProps<"button">, keyof Common>;

export function buttonClass({ variant = "dark", size = "md", arrow = false, fill, className = "" }: Omit<Common, "children">) {
  const v = variants[variant];
  const pad = arrow
    ? size === "sm" ? "py-1.5 pr-1.5 pl-5" : "py-2 pr-2 pl-6"
    : size === "sm" ? "px-5 py-2.5" : "px-6 py-3";
  return `focus-ring btn-fill btn-fill-${fill ?? v.fill} group inline-flex min-h-11 items-center gap-3 rounded-full font-semibold ${size === "sm" ? "text-sm" : ""} ${pad} ${v.cls} ${className}`;
}

export function Button(props: LinkProps | ButtonProps) {
  const { children, variant, size, arrow, fill, className, ...rest } = props;
  const cls = buttonClass({ variant, size, arrow, fill, className });
  const inner = <><RollText>{children}</RollText>{arrow && <Arrow />}</>;

  if (rest.href === undefined) {
    const { type = "button", ...btn } = rest as Omit<ButtonProps, keyof Common>;
    return <button type={type} className={cls} {...btn}>{inner}</button>;
  }
  const { href, ...a } = rest as Omit<LinkProps, keyof Common>;
  if (href.startsWith("/")) return <Link href={href} className={cls} {...a}>{inner}</Link>;
  const external = href.startsWith("http");
  return <a href={href} className={cls} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} {...a}>{inner}</a>;
}
