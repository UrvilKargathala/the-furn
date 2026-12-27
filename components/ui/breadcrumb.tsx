import Link from "next/link";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  className?: string;
}

export function Breadcrumb({ items, className = "" }: { items: readonly BreadcrumbItem[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex min-w-0 items-center gap-2 text-sm text-ink/65">
        {items.map((item, i) => {
          const isCurrent = i === items.length - 1 || !item.href;
          return (
            <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-2">
              {i > 0 && <span aria-hidden="true" className="shrink-0">/</span>}
              {isCurrent ? (
                <span aria-current="page" className={`text-ink ${item.className ?? ""}`.trim()}>
                  {item.label}
                </span>
              ) : (
                <Link href={item.href!} className="inline-flex min-h-11 shrink-0 items-center hover:text-ink">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
