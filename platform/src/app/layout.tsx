import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Literata } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { appUrl } from "@/lib/utils";

const body = IBM_Plex_Sans({ subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"], variable: "--font-body", display: "swap", weight: ["400", "500", "600", "700"] });
const display = Literata({ subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"], variable: "--font-display", display: "swap", weight: ["400", "500", "600", "700"] });
const mono = IBM_Plex_Mono({ subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"], variable: "--font-mono", display: "swap", weight: ["400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: "{sharm} — портфолио креативных профессионалов", template: "%s — {sharm}" },
  description: "Платформа-портфолио для компаний, музыкантов, 3D-художников и креативных команд. Реальные профили, проекты и контакты.",
  openGraph: { title: "{sharm}", description: "Портфолио креативных профессионалов и компаний.", type: "website", locale: "ru_RU" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className={`${body.variable} ${display.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#content">К содержанию</a>
        <SiteHeader />
        <main id="content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}