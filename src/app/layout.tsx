import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { lightTheme } from "./theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mon budget | Expense Planner",
  description: "Prépare ton budget mensuel et sa projection annuelle à partir de tes revenus, dépenses et épargne.",
};

export const viewport: Viewport = lightTheme;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
