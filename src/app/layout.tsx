import type { Metadata } from "next";
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GeoPulse — Geopolitical Intelligence & Sentiment Analytics",
  description:
    "Platform pemantauan berita hubungan internasional, trajektori sentimen, dan eskalasi risiko berbasis PostgreSQL relasional & Custom LLM.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#09090B] text-[#F4F4F5] selection:bg-white/15 selection:text-white">
        {children}
      </body>
    </html>
  );
}
