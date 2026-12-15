import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Header } from "@/components/layout/Header";
import { BottomNavigation } from "@/components/layout/BottomNavigation";
import "./globals.css";

// Letreiro gordo de pincel: títulos, botões e números
const vendoGelinho = localFont({
  src: "./fonts/vendo-gelinho.woff2",
  variable: "--font-gelinho",
  display: "swap",
});

// Pincel fino: complemento do letreiro e colunas alternadas da cartela
const duchaCompleta = localFont({
  src: "./fonts/ducha-completa.woff2",
  variable: "--font-ducha",
  display: "swap",
});

// Texto corrido e informações miúdas
const barlow = localFont({
  src: [
    { path: "./fonts/barlow-500.woff2", weight: "500" },
    { path: "./fonts/barlow-700.woff2", weight: "700" },
  ],
  variable: "--font-barlow",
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
  themeColor: "#D92B1C",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${vendoGelinho.variable} ${duchaCompleta.variable} ${barlow.variable} h-full antialiased`}
    >
      <body className="paper-canvas min-h-full flex flex-col text-ink">
        <Suspense
          fallback={
            <header className="sticky top-0 z-30 h-16 bg-riso-red safe-top" />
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
