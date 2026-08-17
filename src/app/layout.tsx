import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"

import { LegacyPwaCleanup } from "@/components/runtime/legacy-pwa-cleanup"
import { TooltipProvider } from "@/components/ui/tooltip"

import "./globals.css"

const inter = localFont({
  variable: "--font-inter",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
  src: [
    { path: "../assets/fonts/Inter-Regular.ttf", weight: "400", style: "normal" },
    { path: "../assets/fonts/Inter-Medium.ttf", weight: "500", style: "normal" },
    { path: "../assets/fonts/Inter-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../assets/fonts/Inter-Bold.ttf", weight: "700", style: "normal" },
  ],
})

const jetBrainsMono = localFont({
  variable: "--font-jetbrains-mono",
  display: "swap",
  fallback: ["Consolas", "monospace"],
  src: [
    { path: "../assets/fonts/JetBrainsMono-Regular.ttf", weight: "400", style: "normal" },
    { path: "../assets/fonts/JetBrainsMono-Medium.ttf", weight: "500", style: "normal" },
  ],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000"),
  applicationName: "Fluxivo",
  title: {
    default: "Fluxivo — objetivos financeiros compartilhados",
    template: "%s · Fluxivo",
  },
  description:
    "Organize metas, orçamento e movimentações de objetivos financeiros compartilhados com clareza.",
  icons: {
    icon: [
      { url: "/brand/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/icon.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Fluxivo",
    title: "Fluxivo — objetivos financeiros compartilhados",
    description:
      "Organize metas, orçamento e movimentações de objetivos financeiros compartilhados com clareza.",
  },
}

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#061B49",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      data-scroll-behavior="smooth"
      lang="pt-BR"
      className={`${inter.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <head>
        <LegacyPwaCleanup />
      </head>
      <body className="flex min-h-full flex-col">
        <a className="skip-link" href="#conteudo-principal">
          Pular para o conteúdo
        </a>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  )
}
