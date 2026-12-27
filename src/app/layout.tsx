import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/app-store";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RecoverCreditsModal } from "@/components/RecoverCreditsModal";
import { InstallAppModal } from "@/components/InstallAppModal";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FotoVenta IA — Fotos de Producto con IA y Flyers para Vender Más en Argentina",
  description:
    "Transformá fotos caseras del celular en fotos profesionales de catálogo para Mercado Libre (#FFFFFF), Instagram y WhatsApp. Incluye creador de flyers exprés sin IA y packs en pesos con Mercado Pago.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FotoVenta IA",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#ea580c",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR" className={`${inter.variable} ${jakarta.variable} overflow-x-hidden`}>
      <body className="min-h-screen w-full max-w-full overflow-x-hidden font-sans antialiased bg-slate-50 text-slate-900 flex flex-col">
        <AppProvider>
          <Navbar />
          <main className="flex-1 w-full max-w-full overflow-x-hidden pb-20 md:pb-0">
            {children}
          </main>
          <Footer />
          <RecoverCreditsModal />
          <InstallAppModal />
        </AppProvider>
      </body>
    </html>
  );
}
