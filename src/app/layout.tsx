import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import {
  Archivo_Black,
  Caveat,
  Space_Grotesk,
  Space_Mono,
} from "next/font/google";
import { Header } from "@/components/layout/Header";
import { BottomNavigation } from "@/components/layout/BottomNavigation";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-archivo-black",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-caveat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Bingo! — Cartela de bolso",
    template: "%s | Bingo!",
  },
  description:
    "Cadastre sua cartela física de bingo por foto ou manualmente e acompanhe a partida com carimbo e marcador no celular.",
  applicationName: "Bingo!",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Bingo!",
  },
};

export const viewport: Viewport = {
  themeColor: "#1E4DB7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${spaceGrotesk.variable} ${archivoBlack.variable} ${spaceMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="paper-canvas min-h-full flex flex-col text-ink">
        <Suspense
          fallback={
            <header className="sticky top-0 z-30 h-16 border-b-2 border-ink bg-paper-card safe-top" />
          }
        >
          <Header />
        </Suspense>
        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pt-5 pb-24 sm:px-6 md:pb-10">
          {children}
        </main>
        <Suspense fallback={null}>
          <BottomNavigation />
        </Suspense>
      </body>
    </html>
  );
}
