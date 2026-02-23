import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mahakama | Jurisprudence et Lois Comoriennes",
  description: "Moteur de recherche et assistant IA spécialisé dans le droit et la jurisprudence de l'Union des Comores.",
  keywords: ["droit comorien", "lois comores", "justice", "juridiction comores", "codes comoriens", "décrets", "jurisprudence", "mahakama", "ia juridique"],
  openGraph: {
    title: "Mahakama",
    description: "Recherchez rapidement dans les textes de lois des Comores avec l'IA Mahakama.",
    type: "website",
    locale: "fr_FR",
    siteName: "Mahakama"
  },
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192x192.png",
    apple: "/icon-192x192.png"
  },
  themeColor: "#3b82f6"
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
