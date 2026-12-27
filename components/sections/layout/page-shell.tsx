import { SmoothScroll } from "@/components/motion";
import { SkipLink } from "./skip-link";
import { Nav } from "./nav";
import { Footer } from "./footer";

export interface PageShellProps {
  children: React.ReactNode;
  light?: boolean;
  showNav?: boolean;
  smoothScroll?: boolean;
}

export function PageShell({
  children,
  light = false,
  showNav = true,
  smoothScroll = true,
}: PageShellProps) {
  return (
    <>
      {smoothScroll && <SmoothScroll />}
      <SkipLink />
      <Nav light={light} show={showNav} />
      <main
        id="main-content"
        tabIndex={-1}
        className="outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brass"
      >
        {children}
      </main>
      <Footer />
    </>
  );
}
