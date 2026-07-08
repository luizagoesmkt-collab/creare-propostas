import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/ui/BottomNav";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";

export const metadata: Metadata = {
  title: {
    default: "Partiu Bahia",
    template: "%s | Partiu Bahia",
  },
  description:
    "Guia de bolso de Porto Seguro e região: os melhores lugares, avaliados por quem foi de verdade.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Partiu Bahia",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0e14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased bg-night text-sand">
        <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col pb-20">
          {children}
        </div>
        <BottomNav />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
