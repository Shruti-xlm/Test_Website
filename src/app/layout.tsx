import type { Metadata } from "next";
import { Mulish } from "next/font/google";
import { client } from "@/sanity/client";
import { SITE_SETTINGS_QUERY } from "@/sanity/queries";
import type { SiteSettings } from "@/sanity/types";
import { Header } from "@/components/Header";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { withMockFallback } from "@/lib/mock-content";
import "./globals.css";

const mulish = Mulish({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-mulish",
  display: "swap",
});

async function loadSettings(): Promise<SiteSettings> {
  try {
    const settings = await client.fetch<SiteSettings | null>(SITE_SETTINGS_QUERY);
    return withMockFallback(settings, [], [], []).settings;
  } catch {
    return withMockFallback(null, [], [], []).settings;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await loadSettings();
  const seo = settings.seo;
  const title = seo?.title ?? settings.siteName ?? "xLM Continuous Intelligence";
  const description =
    seo?.description ??
    "Validate faster, audit smarter, and stay inspection-ready with xLM Continuous Intelligence.";

  return { title, description, openGraph: { title, description } };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await loadSettings();

  return (
    <html lang="en" className={`${mulish.variable} h-full scroll-smooth`}>
      <body className="flex min-h-full flex-col bg-ground font-sans text-ink-950 antialiased">
        <Header announcement={settings.announcement} />
        <Navbar settings={settings} />
        <main className="flex flex-1 flex-col">{children}</main>
        <Footer settings={settings} />
        <a
          href="#home"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:shadow-sm"
        >
          Skip to main content
        </a>
      </body>
    </html>
  );
}