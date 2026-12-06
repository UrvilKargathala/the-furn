import { HoverCursor } from "@/components/motion";
import { MobileContactBar } from "@/components/sections";
import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { BUSINESS, SITE_URL } from "./content/site";
import { JsonLd, businessLd, organizationLd, websiteLd } from "./seo";
import { Analytics } from "./analytics";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "THE FURN | Modular Kitchens, Wardrobes & Furniture in Surat",
    template: "%s | THE FURN",
  },
  description: "Modular kitchens, wardrobes and furniture in Surat. Design and execution, experience since 2004. Visit our studio to see more. +91 99256 18895",
  applicationName: BUSINESS.name,
  keywords: ["modular kitchen Surat", "wardrobe Surat", "modular furniture Surat", "TV unit design", "custom furniture Gujarat", "home interiors Surat"],
  authors: [{ name: BUSINESS.name, url: SITE_URL }],
  creator: BUSINESS.name,
  publisher: BUSINESS.name,
  category: "Modular Furniture",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: BUSINESS.name,
    locale: "en_IN",
    url: "/",
    title: "THE FURN | Modular Kitchens, Wardrobes & Furniture in Surat",
    description: "Modular kitchens, wardrobes and furniture in Surat. Design and execution, experience since 2004. Visit our studio to see more. +91 99256 18895",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-video-preview": -1, "max-snippet": -1 } },
  formatDetection: { telephone: true, email: true, address: true },
  other: {
    "geo.region": "IN-GJ",
    "geo.placename": BUSINESS.city,
  },
};

export const viewport: Viewport = { themeColor: "#1b1915" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={manrope.variable}>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <JsonLd data={organizationLd} />
        <JsonLd data={businessLd} />
        <JsonLd data={websiteLd} />
        {children}<HoverCursor /><MobileContactBar />
        <Analytics />
      </body>
    </html>
  );
}
