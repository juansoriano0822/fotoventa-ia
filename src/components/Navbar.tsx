"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Camera,
  CreditCard,
  Download,
  Home,
  LayoutTemplate,
  RefreshCw,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useAppStore } from "@/lib/app-store";

const NAV_LINKS = [
  { href: "/estudio-ia", label: "Estudio IA", icon: Sparkles },
  { href: "/flyers", label: "Flyers Gratis", icon: LayoutTemplate },
  { href: "/precios", label: "Precios", icon: CreditCard },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    hydrated,
    aiCredits,
    flyersUnlimited,
    isInstalledPwa,
    openRecoverModal,
    triggerPwaInstall,
  } = useAppStore();

  return (
    <>
      <header className="sticky top-0 z-40 w-full max-w-full bg-white border-b border-slate-200 overflow-x-clip">
        <div className="max-w-6xl w-full mx-auto px-2.5 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0 focus:outline-none"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <div className="leading-tight min-w-0">
              <span className="font-display font-extrabold text-[15px] sm:text-lg tracking-tight text-slate-900 whitespace-nowrap block">
                FotoVenta <span className="text-brand-600">IA</span>
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 -mt-0.5 whitespace-nowrap">
                Estudio + Flyers · Argentina
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1 shrink-0">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right actions — diseñado para entrar 100% desde 320px/360px sin desborde */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0 min-w-0">
            {/* Saldo de créditos */}
            {hydrated && (
              <Link
                href="/precios"
                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg sm:rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] sm:text-sm font-bold transition-colors whitespace-nowrap"
                title="Tus créditos IA disponibles"
              >
                <Sparkles className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                <span>
                  {aiCredits > 0
                    ? `${aiCredits} ${aiCredits === 1 ? "foto" : "fotos"}`
                    : flyersUnlimited
                    ? "0 fotos"
                    : "1 gratis"}
                </span>
              </Link>
            )}

            {/* Recuperar créditos */}
            <button
              type="button"
              onClick={openRecoverModal}
              aria-label="Ya compré / Recuperar créditos"
              className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg sm:rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              title="Ya compré / Recuperar créditos entre celular y PC"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="hidden lg:inline">Ya compré / Recuperar</span>
              <span className="hidden min-[420px]:inline lg:hidden">Recuperar</span>
            </button>

            {/* Botón Instalar App PWA */}
            {isInstalledPwa ? (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                App instalada
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void triggerPwaInstall()}
                className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg sm:rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] sm:text-sm font-semibold transition-colors whitespace-nowrap"
                title="Instalar FotoVenta IA en tu Celular o PC"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Instalar App</span>
                <span className="hidden min-[360px]:inline sm:hidden">Instalar</span>
                <span className="min-[360px]:hidden">App</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Navegación móvil inferior estilo App nativa (100% ancho visible, sin backdrop-blur) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 w-full max-w-[100vw] z-40 bg-white border-t border-slate-200 pb-safe overflow-hidden"
      >
        <div className="grid grid-cols-4 w-full h-14">
          {[
            { href: "/", label: "Inicio", icon: Home },
            { href: "/estudio-ia", label: "Estudio IA", icon: Sparkles },
            { href: "/flyers", label: "Flyers", icon: LayoutTemplate },
            { href: "/precios", label: "Precios", icon: CreditCard },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`min-w-0 w-full px-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                  active ? "text-brand-600" : "text-slate-500"
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate max-w-full leading-tight">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
