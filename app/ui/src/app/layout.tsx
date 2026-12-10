import type { Metadata } from "next";

import { Header } from "@/components/header";
import { Providers } from "@/redux-store/providers";

import "./globals.css";

export const metadata: Metadata = {
  title: "web-template",
  description: "Web application starter",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Header />
          <main className="mx-auto max-w-4xl px-4 py-12">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
