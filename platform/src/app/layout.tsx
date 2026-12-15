import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { appUrl } from "@/lib/app-url";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: "{sharm} — компании, авторы, работы", template: "%s — {sharm}" },
  description: "{sharm} — каталог компаний, музыкантов, 3D-художников и творческих специалистов. Профили, проекты, обсуждения и избранное.",
  applicationName: "{sharm}",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "{sharm}",
    title: "{sharm} — компании, авторы, работы",
    description: "{sharm} — каталог компаний, музыкантов, 3D-художников и творческих специалистов.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "{sharm} — компании, авторы, работы",
    description: "{sharm} — каталог компаний, музыкантов, 3D-художников и творческих специалистов.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f3f0e8",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        <a className="skip-link" href="#main-content">Перейти к содержимому</a>
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
