import type { Metadata } from "next";
import { Public_Sans, Source_Serif_4 } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

// Interfaz: Public Sans, diseñada para servicios de gobierno.
const publicSans = Public_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-public-sans" });
// Solo para fragmentos citados del pliego: la serif marca «estas son las palabras del documento».
const sourceSerif = Source_Serif_4({ subsets: ["latin", "latin-ext"], variable: "--font-source-serif" });

export const metadata: Metadata = {
  title: { default: "Licita", template: "%s · Licita" },
  description:
    "Encuentra procesos de SECOP II, analiza el pliego y mira qué le falta a tu empresa para presentarse, con citas a cada página.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CO" className={`${publicSans.variable} ${sourceSerif.variable}`}>
      <body className="min-h-dvh antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
