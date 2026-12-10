import type { Metadata } from "next";
import { Barlow_Semi_Condensed, Jersey_10, Silkscreen } from "next/font/google";

import "./globals.css";

const jersey = Jersey_10({ weight: "400", subsets: ["latin"], variable: "--font-jersey" });
const silkscreen = Silkscreen({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-silkscreen" });
const barlow = Barlow_Semi_Condensed({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-barlow",
});

export const metadata: Metadata = {
  title: "Take a Swing",
  description: "Five swings to name the mystery MLB player.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="night"
      className={`${jersey.variable} ${silkscreen.variable} ${barlow.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
