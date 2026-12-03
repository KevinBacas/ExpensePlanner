import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mon budget | Expense Planner",
  description: "Prépare ton budget mensuel et sa projection annuelle à partir de tes revenus, dépenses et épargne.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f4ec" },
    { media: "(prefers-color-scheme: dark)", color: "#151d18" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-budget-canvas font-sans text-budget-ink">{children}</body>
    </html>
  );
}
