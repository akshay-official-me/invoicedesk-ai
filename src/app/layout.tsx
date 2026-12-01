import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import { AISettingsProvider } from "@/lib/ai-settings";
import { themeInitScript } from "@/components/kit/theme-toggle";
import "./globals.css";

// next/font fetches these free fonts at build time and self-hosts them: no CDN request at runtime.
const sans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const display = Source_Serif_4({ variable: "--font-source-serif", subsets: ["latin"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "InvoiceDesk AI: invoice extraction and checks with human approval (demo)",
  description: "Portfolio demo: extract invoice fields, flag mismatches (totals, duplicates, missing tax IDs, PO mismatch), approve, and export a QuickBooks-style CSV. Sample data, bring your own key.",
  icons: { icon: "/icon.svg" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInitScript }} /></head>
      <body className="flex min-h-full flex-col"><AISettingsProvider>{children}</AISettingsProvider></body>
    </html>
  );
}
