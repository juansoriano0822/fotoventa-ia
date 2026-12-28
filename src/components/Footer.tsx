"use client";

import Link from "next/link";
import { Camera, Download, RefreshCw } from "lucide-react";
import { useAppStore } from "@/lib/app-store";

export function Footer() {
  const { openRecoverModal, triggerPwaInstall, isInstalledPwa } = useAppStore();
  const envEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  const supportEmail =
    envEmail && envEmail.toLowerCase() !== "soporte@fotoventa.com.ar"
      ? envEmail
      : "servimarketapp@gmail.com";

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-16 w-full max-w-full overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </span>
            <span className="font-display font-extrabold text-lg text-white">
              FotoVenta <span className="text-brand-400">IA</span>
            </span>
          </div>
          <p className="text-sm text-slate-400 max-w-md leading-relaxed">
            Estudio fotográfico con inteligencia artificial y creador de flyers exprés pensado
            para emprendedores, comerciantes y vendedores de Mercado Libre, Instagram y WhatsApp
            en Argentina.
          </p>
          <div className="flex flex-wrap gap-2.5 mt-5">
            {!isInstalledPwa && (
              <button
                type="button"
                onClick={() => void triggerPwaInstall()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Instalar App en Celular / PC
              </button>
            )}
            <button
              type="button"
              onClick={openRecoverModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Ya compré / Recuperar créditos
            </button>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">Herramientas</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/estudio-ia" className="hover:text-white transition-colors">
                Estudio de Fotos IA
              </Link>
            </li>
            <li>
              <Link href="/flyers" className="hover:text-white transition-colors">
                Creador de Flyers Sin IA
              </Link>
            </li>
            <li>
              <Link href="/precios" className="hover:text-white transition-colors">
                Packs en Pesos (ARS)
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">Soporte y Legales</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/contacto" className="hover:text-white transition-colors">
                Contacto y Ayuda
              </Link>
            </li>
            <li>
              <Link href="/terminos" className="hover:text-white transition-colors">
                Términos de Uso
              </Link>
            </li>
            <li>
              <Link href="/privacidad" className="hover:text-white transition-colors">
                Política de Privacidad
              </Link>
            </li>
            <li>
              <a
                href={`mailto:${supportEmail}`}
                className="text-brand-400 hover:text-brand-300 transition-colors break-all"
              >
                {supportEmail}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} FotoVenta IA Argentina. Todos los derechos reservados.</p>
          <p>Pagos procesados de forma segura en pesos argentinos (ARS) por Mercado Pago.</p>
        </div>
      </div>
    </footer>
  );
}
