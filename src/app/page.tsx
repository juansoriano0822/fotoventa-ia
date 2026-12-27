"use client";

import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  Download,
  LayoutTemplate,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Zap,
} from "lucide-react";
import { CREDIT_PACKS, formatArs, getPricePerPhotoArs } from "@/lib/pricing";
import { STUDIO_STYLES } from "@/lib/studio-styles";
import { FLYER_TEMPLATES } from "@/lib/flyer-renderer";
import { useAppStore } from "@/lib/app-store";

export default function HomePage() {
  const { triggerPwaInstall, isInstalledPwa, openRecoverModal } = useAppStore();

  return (
    <div className="bg-slate-50">
      {/* HERO */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Hecho para Mercado Libre, Instagram y WhatsApp · Cobro en Pesos ARS
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-slate-900 tracking-tight leading-[1.1]">
              Transformá fotos caseras del celular en{" "}
              <span className="text-brand-600">fotos que venden</span> en 1 clic.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              Subí la foto de tu producto, elegí el estilo (Fondo Blanco Mercado Libre{" "}
              <span className="font-semibold text-slate-800">1200×1200 #FFFFFF</span>,
              Estudio, Gastronomía o Urbano) y armá flyers publicitarios con precio en
              pesos en segundos. <strong>Sin registrarte ni crear contraseñas.</strong>
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                href="/estudio-ia"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base shadow-sm transition-colors"
              >
                <Sparkles className="w-5 h-5" />
                Probar 1 Foto IA Gratis
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/flyers"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-base transition-colors"
              >
                <LayoutTemplate className="w-5 h-5" />
                Crear Flyer Gratis (Sin IA)
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                1 foto IA gratis con descarga incluida
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                3 flyers gratis sin pedir email
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                Packs desde $2.900 ARS con Mercado Pago
              </span>
            </div>
          </div>

          {/* Tarjeta visual demostrativa (liviana, 100% vector + CSS, cero imágenes pesadas) */}
          <div className="lg:col-span-5">
            <div className="bg-slate-900 rounded-3xl p-5 sm:p-6 text-white shadow-xl border border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Camera className="w-4 h-4 text-brand-400" />
                  Pipeline automático fal.ai + Flyers
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-bold">
                  1:1 y 9:16
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                {/* Antes */}
                <div className="rounded-2xl bg-slate-800 border border-slate-700 p-3.5 flex flex-col justify-between min-h-[170px]">
                  <span className="self-start px-2 py-0.5 rounded bg-slate-700 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    Foto del celu
                  </span>
                  <div className="my-3 text-center">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-900/50 border border-amber-700/40 flex items-center justify-center text-3xl">
                      🧉
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">
                      Mesa desordenada y luz casera
                    </p>
                  </div>
                </div>

                {/* Después */}
                <div className="rounded-2xl bg-white text-slate-900 p-3.5 flex flex-col justify-between min-h-[170px] ring-2 ring-brand-500">
                  <span className="self-start px-2 py-0.5 rounded bg-brand-600 text-[10px] font-bold uppercase tracking-wider text-white">
                    Estudio IA
                  </span>
                  <div className="my-3 text-center">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-50 border border-slate-200 shadow-md flex items-center justify-center text-3xl">
                      🧉
                    </div>
                    <p className="text-[11px] font-semibold text-slate-700 mt-2">
                      #FFFFFF puro + sombra suave
                    </p>
                  </div>
                </div>
              </div>

              {/* Mini barra flyer */}
              <div className="rounded-2xl bg-gradient-to-r from-red-600 to-orange-600 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded bg-yellow-400 text-red-950 text-[10px] font-black uppercase">
                    Envío Gratis
                  </span>
                  <p className="font-display font-extrabold text-sm mt-1">
                    Mate Imperial Artesanal
                  </p>
                  <p className="text-xs text-red-100">Listo para Estado de WhatsApp</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-[10px] line-through text-red-200">
                    $ 34.900
                  </span>
                  <span className="font-display font-black text-xl text-yellow-300">
                    $ 27.900
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 ESTILOS IA EN 1 CLIC */}
      <section className="max-w-6xl mx-auto px-4 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              1. Estudio de Fotos con IA
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mt-1">
              4 estilos profesionales en 1 clic, sin escribir prompts
            </h2>
          </div>
          <Link
            href="/estudio-ia"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 hover:text-brand-700"
          >
            Ir al Estudio IA
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STUDIO_STYLES.map((style) => (
            <Link
              key={style.id}
              href={`/estudio-ia?estilo=${style.id}`}
              className="group bg-white rounded-2xl border border-slate-200 p-5 hover:border-brand-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div
                  className={`h-24 rounded-xl border mb-4 flex items-end p-2.5 ${style.swatchClass}`}
                >
                  <span className="px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[11px] font-bold">
                    {style.badge}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-slate-900 group-hover:text-brand-600 transition-colors">
                  {style.name}
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {style.description}
                </p>
              </div>
              <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-slate-100">
                <strong>Ideal:</strong> {style.idealFor}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* CREADOR DE FLYERS SIN IA */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                2. Creador de Flyers Exprés Sin IA · Instantáneo
              </span>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mt-1">
                Placas listas para Estados de WhatsApp e Instagram en 20 segundos
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
                Poné el título, el precio gigante en pesos argentinos, etiqueta de oferta y
                tu WhatsApp o @instagram. Probá 3 descargas PNG gratis sin dejar tu email.
              </p>
            </div>
            <Link
              href="/flyers"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shrink-0"
            >
              Abrir Creador de Flyers
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FLYER_TEMPLATES.map((tpl) => (
              <Link
                key={tpl.id}
                href={`/flyers?plantilla=${tpl.id}`}
                className="group rounded-2xl border border-slate-200 p-4 bg-slate-50 hover:bg-white hover:border-brand-400 transition-all"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className={`w-11 h-11 rounded-xl ${tpl.swatchBg} flex items-center justify-center shrink-0`}
                  >
                    <span className={`w-4 h-4 rounded-full ${tpl.swatchAccent}`} />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900 group-hover:text-brand-600">
                      {tpl.name}
                    </h3>
                    <p className="text-xs text-slate-500">{tpl.subtitle}</p>
                  </div>
                </div>
                <span className="inline-block text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg">
                  Usar plantilla →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CÓMO FUNCIONA */}
      <section className="max-w-6xl mx-auto px-4 py-14">
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 text-center mb-10">
          Pensado para el ritmo de tu comercio
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: Smartphone,
              step: "Paso 1",
              title: "Sacá la foto con tu celular",
              text: "No hace falta cámara profesional ni caja de luz. Subí cualquier producto: ropa, zapatillas, comida, mates, electrónica o cosmética.",
            },
            {
              icon: Zap,
              step: "Paso 2",
              title: "Elegí estilo o plantilla en 1 clic",
              text: "La IA recorta el fondo con precisión y lo integra con sombras naturales en formato 1:1 o 9:16. Después podés sumarle precio en el Flyer.",
            },
            {
              icon: Store,
              step: "Paso 3",
              title: "Descargá y publicá hoy mismo",
              text: "Subí directo a Mercado Libre sin rechazos, a tu feed de Instagram o mandalo por WhatsApp a tus clientes.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white rounded-2xl border border-slate-200 p-6"
              >
                <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold uppercase text-brand-600">
                  {item.step}
                </span>
                <h3 className="font-display font-bold text-lg text-slate-900 mt-1">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {item.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* PACKS EN PESOS ARS */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Precios claros en Pesos Argentinos
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 mt-1">
              Pagás una vez con Mercado Pago. Tus créditos no vencen.
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Todos los packs incluyen el Creador de Flyers Sin IA ilimitado para siempre.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {CREDIT_PACKS.map((pack) => (
              <div
                key={pack.id}
                className={`rounded-2xl p-6 flex flex-col justify-between border ${
                  pack.highlight
                    ? "bg-slate-900 text-white border-slate-900 shadow-lg"
                    : "bg-slate-50 text-slate-900 border-slate-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-display font-extrabold text-xl">{pack.title}</h3>
                    {pack.badge && (
                      <span className="px-2.5 py-0.5 rounded-full bg-brand-500 text-white text-[11px] font-bold">
                        {pack.badge}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-sm ${
                      pack.highlight ? "text-slate-300" : "text-slate-600"
                    }`}
                  >
                    {pack.subtitle}
                  </p>

                  <div className="mt-5 mb-1 flex items-baseline gap-2">
                    <span className="font-display font-black text-4xl">
                      {formatArs(pack.priceArs)}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        pack.highlight ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      ARS · Pago único
                    </span>
                  </div>
                  <p
                    className={`text-xs font-semibold mb-5 ${
                      pack.highlight ? "text-brand-400" : "text-brand-700"
                    }`}
                  >
                    {pack.credits} fotos IA ({formatArs(getPricePerPhotoArs(pack))} c/u) +
                    Flyers ilimitados
                  </p>

                  <ul className="space-y-2 text-sm mb-6">
                    {pack.features.slice(0, 4).map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            pack.highlight ? "text-emerald-400" : "text-emerald-600"
                          }`}
                        />
                        <span
                          className={
                            pack.highlight ? "text-slate-200" : "text-slate-700"
                          }
                        >
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/precios?pack=${pack.id}`}
                  className={`w-full py-3 px-4 rounded-xl text-center text-sm font-bold transition-colors ${
                    pack.highlight
                      ? "bg-brand-500 hover:bg-brand-600 text-white"
                      : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  Elegir {pack.title}
                </Link>
              </div>
            ))}
          </div>

          <div className="text-center mt-6">
            <button
              type="button"
              onClick={openRecoverModal}
              className="text-sm font-semibold text-brand-700 hover:text-brand-800 underline underline-offset-4"
            >
              ¿Ya compraste un pack en otro dispositivo? Recuperá tus créditos acá
            </button>
          </div>
        </div>
      </section>

      {/* BANNER PWA INSTALABLE */}
      <section className="max-w-6xl mx-auto px-4 py-14">
        <div className="rounded-3xl bg-slate-900 text-white p-7 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-400">
              <ShieldCheck className="w-4 h-4" />
              App Web Instalable (PWA) · Liviana y rápida
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl">
              Llevá FotoVenta IA en la pantalla de inicio de tu celular o PC
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              No ocupa espacio como una app pesada de tienda. Instalala en 2 segundos para
              sacar fotos de tus productos nuevos y armar placas apenas llega mercadería.
            </p>
          </div>

          {!isInstalledPwa ? (
            <button
              type="button"
              onClick={() => void triggerPwaInstall()}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm sm:text-base shrink-0 transition-colors"
            >
              <Download className="w-5 h-5" />
              Instalar App en Celular / PC
            </button>
          ) : (
            <span className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-sm shrink-0">
              <Check className="w-5 h-5" />
              App instalada en este dispositivo
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
