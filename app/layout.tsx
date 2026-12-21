import type { Metadata } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const plex = IBM_Plex_Mono({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "GitWrap — Your 2026 on GitHub",
  description:
    "A Spotify Wrapped-style story of any GitHub year. Real contribution data, shareable cards, no sign-in required.",
  openGraph: {
    title: "GitWrap — Your 2026 on GitHub",
    description:
      "Turn a GitHub username into a shareable 2026 Wrapped story.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${instrument.variable} ${plex.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
