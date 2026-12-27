"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Download,
  ImagePlus,
  LayoutTemplate,
  Lock,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
} from "lucide-react";
import {
  buildFlyerShareText,
  createSampleProductDataUrl,
  FLYER_TEMPLATES,
  FlyerConfig,
  FlyerTemplateId,
  PROMO_TAG_PRESETS,
  renderFlyerToCanvas,
} from "@/lib/flyer-renderer";
import { AspectRatioId } from "@/lib/studio-styles";
import { FREE_FLYER_DOWNLOADS_LIMIT } from "@/lib/pricing";
import { useAppStore } from "@/lib/app-store";
import { compressImageFileToDataUrl, triggerFileDownload } from "@/lib/image-client";

const INITIAL_CONFIG: FlyerConfig = {
  template: "oferta_roja",
  aspectRatio: "1:1",
  title: "Mate Imperial Artesanal + Bombilla",
  subtitle: "Cuero vacuno · Envíos a todo el país",
  price: "27900",
  oldPrice: "34900",
  promoTag: "Envío Gratis",
  whatsapp: "11 5555-4444",
  instagram: "@tutienda.ar",
  imageFit: "cover",
  imageZoom: 1,
  imageOffsetX: 0,
  imageOffsetY: 0,
};

function FlyersEditorContent() {
  const searchParams = useSearchParams();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const {
    hydrated,
    flyersUnlimited,
    remainingFreeFlyers,
    canDownloadFlyer,
    pendingFlyerImage,
    setPendingFlyerImage,
    recordFreeFlyerDownload,
    openRecoverModal,
  } = useAppStore();

  const [config, setConfig] = useState<FlyerConfig>(INITIAL_CONFIG);
  const [imageSrc, setImageSrc] = useState<string>("");
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [downloadedNotice, setDownloadedNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Plantilla inicial desde ?plantilla=...
  useEffect(() => {
    const tpl = searchParams.get("plantilla") as FlyerTemplateId | null;
    if (tpl && FLYER_TEMPLATES.some((t) => t.id === tpl)) {
      setConfig((prev) => ({ ...prev, template: tpl }));
    }
  }, [searchParams]);

  // Cargar automáticamente la foto generada en /estudio-ia o la imagen de muestra
  useEffect(() => {
    if (pendingFlyerImage) {
      setImageSrc(pendingFlyerImage);
      return;
    }
    if (!imageSrc) {
      setImageSrc(createSampleProductDataUrl());
    }
  }, [pendingFlyerImage, imageSrc]);

  // Cargar objeto HTMLImageElement para dibujar en Canvas
  useEffect(() => {
    if (!imageSrc) {
      setLoadedImg(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) setLoadedImg(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedImg(null);
    };
    img.src = imageSrc;
    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  // Re-render instantáneo en Canvas al cambiar cualquier parámetro o foto
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderFlyerToCanvas(canvas, config, loadedImg);
  }, [config, loadedImg]);

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith("image/")) {
      setUploadError("Elegí una imagen JPG, PNG o WEBP.");
      return;
    }
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1600, 0.92);
      setPendingFlyerImage(null);
      setImageSrc(dataUrl);
      setConfig((prev) => ({
        ...prev,
        imageZoom: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
      }));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "No pudimos cargar esa foto."
      );
    }
  }

  function exportCanvasPng(): string | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    renderFlyerToCanvas(canvas, config, loadedImg);
    return canvas.toDataURL("image/png");
  }

  function handleDownloadPng() {
    if (!canDownloadFlyer) return;
    const pngUrl = exportCanvasPng();
    if (!pngUrl) return;

    const slug = (config.title || "flyer")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    const filename = `flyer-${slug || "producto"}-${config.aspectRatio.replace(":", "x")}.png`;
    triggerFileDownload(pngUrl, filename);

    if (!flyersUnlimited) {
      recordFreeFlyerDownload();
    }

    setDownloadedNotice("¡Flyer PNG descargado en alta calidad!");
    setTimeout(() => setDownloadedNotice(null), 4000);
  }

  async function handleShareFlyer() {
    if (!canDownloadFlyer) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderFlyerToCanvas(canvas, config, loadedImg);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    );
    if (!blob) return;

    const file = new File([blob], "flyer-fotoventa.png", { type: "image/png" });
    const shareText = buildFlyerShareText(config);

    // Copiamos también el texto sugerido al portapapeles de respaldo (útil si el celular comparte solo imagen)
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }

    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: config.title || "Oferta",
          text: shareText,
          files: [file],
        });
        if (!flyersUnlimited) {
          recordFreeFlyerDownload();
        }
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      // Algunos navegadores móviles rechazan combinar text + files; reintentamos con el archivo y texto ya copiado
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
          });
          if (!flyersUnlimited) {
            recordFreeFlyerDownload();
          }
          setDownloadedNotice(
            "Flyer compartido. También copiamos el texto con precio y link wa.me por si querés pegarlo."
          );
          setTimeout(() => setDownloadedNotice(null), 5000);
          return;
        }
      } catch {
        // Fallback a descarga directa
      }
    }

    handleDownloadPng();
    setDownloadedNotice(
      "¡Flyer descargado y texto sugerido (con precio y link wa.me) copiado al portapapeles!"
    );
    setTimeout(() => setDownloadedNotice(null), 5000);
  }

  return (
    <div className="max-w-6xl w-full mx-auto px-4 py-6 sm:py-10 overflow-x-hidden">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600">
            <LayoutTemplate className="w-3.5 h-3.5" />
            Creador de Flyers Exprés Sin IA · Instantáneo en tu navegador
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-slate-900 mt-1">
            Armá tu placa para WhatsApp e Instagram en segundos
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Subí tu foto (o usá la que creaste con IA), cargá el precio en pesos y descargá
            el PNG listo para publicar.
          </p>
        </div>

        {/* Estado de descargas */}
        {hydrated && (
          <div className="shrink-0">
            {flyersUnlimited ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-sm font-bold">
                <CheckCircle2 className="w-4 h-4" />
                Flyers Ilimitados Activos
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-bold">
                {remainingFreeFlyers} de {FREE_FLYER_DOWNLOADS_LIMIT} descargas gratis (sin
                pedir email)
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA (en móvil arriba la vista previa) */}
        <div className="lg:col-span-5 lg:order-2 lg:sticky lg:top-20 min-w-0 w-full space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 truncate">
                Vista previa ({config.aspectRatio === "9:16" ? "1080×1920" : "1080×1080"})
              </span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold shrink-0">
                {(["1:1", "9:16"] as AspectRatioId[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, aspectRatio: r }))}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      config.aspectRatio === r
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-center bg-slate-100 rounded-xl p-2 overflow-hidden">
              <canvas
                ref={canvasRef}
                className={`rounded-lg shadow-md bg-white max-w-full h-auto ${
                  config.aspectRatio === "9:16"
                    ? "max-h-[540px] w-auto"
                    : "w-full max-w-[460px]"
                }`}
              />
            </div>

            {/* Botones de exportación */}
            <div className="mt-4 space-y-2.5">
              {canDownloadFlyer ? (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-5 h-5" />
                    Descargar Flyer PNG ({config.aspectRatio})
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleShareFlyer()}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    <Share2 className="w-4 h-4" />
                    Compartir directo por WhatsApp
                  </button>
                </>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 text-amber-800 font-bold text-sm">
                    <Lock className="w-4 h-4" />
                    Completaste tus 3 descargas gratuitas
                  </div>
                  <p className="text-xs text-amber-900/80">
                    Desbloqueá <strong>Flyers ilimitados para siempre</strong> + 10 fotos con
                    IA con el Pack Prueba ($2.900 ARS).
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Link
                      href="/precios"
                      className="flex-1 py-2.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                    >
                      Desbloquear desde $2.900
                    </Link>
                    <button
                      type="button"
                      onClick={openRecoverModal}
                      className="py-2.5 px-3 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold"
                    >
                      Ya compré
                    </button>
                  </div>
                </div>
              )}

              {downloadedNotice && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-bold text-center">
                  {downloadedNotice}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA (en desktop izquierda): Controles de edición */}
        <div className="lg:col-span-7 lg:order-1 min-w-0 w-full space-y-5">
          {/* FOTO DEL PRODUCTO */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-slate-900">
                1. Foto del producto
              </h2>
              <Link
                href="/estudio-ia"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Mejorar foto primero con IA →
              </Link>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleFileUpload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                void handleFileUpload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors"
              >
                <ImagePlus className="w-4 h-4 shrink-0" />
                Elegir de galería
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold transition-colors"
              >
                <Camera className="w-4 h-4 shrink-0" />
                Sacar foto con cámara
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({
                      ...p,
                      imageFit: "cover",
                      imageZoom: Math.max(1, p.imageZoom),
                    }))
                  }
                  className={`px-3 py-1.5 rounded-lg ${
                    config.imageFit === "cover"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600"
                  }`}
                >
                  Rellenar marco
                </button>
                <button
                  type="button"
                  onClick={() => setConfig((p) => ({ ...p, imageFit: "contain" }))}
                  className={`px-3 py-1.5 rounded-lg ${
                    config.imageFit === "contain"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600"
                  }`}
                >
                  Ajustar entera
                </button>
              </div>
            </div>

            {uploadError && (
              <p className="text-xs text-red-600 font-medium">{uploadError}</p>
            )}

            {/* Ajuste fino de zoom y posición */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <label className="block text-xs text-slate-600">
                <span className="font-semibold">Zoom ({Math.round(config.imageZoom * 100)}%)</span>
                <input
                  type="range"
                  min={config.imageFit === "cover" ? 1 : 0.75}
                  max={2}
                  step={0.05}
                  value={config.imageZoom}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, imageZoom: Number(e.target.value) }))
                  }
                  className="w-full mt-1 accent-brand-600"
                />
              </label>

              <label className="block text-xs text-slate-600">
                <span className="font-semibold">Mover horizontal</span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={4}
                  value={config.imageOffsetX}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, imageOffsetX: Number(e.target.value) }))
                  }
                  className="w-full mt-1 accent-brand-600"
                />
              </label>

              <label className="block text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Mover vertical</span>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        imageZoom: 1,
                        imageOffsetX: 0,
                        imageOffsetY: 0,
                      }))
                    }
                    className="inline-flex items-center gap-0.5 text-[11px] text-brand-600 font-bold"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Centrar
                  </button>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={4}
                  value={config.imageOffsetY}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, imageOffsetY: Number(e.target.value) }))
                  }
                  className="w-full mt-1 accent-brand-600"
                />
              </label>
            </div>
          </div>

          {/* PLANTILLA VISUAL */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-display font-bold text-base text-slate-900 mb-3">
              2. Elegí la plantilla visual
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FLYER_TEMPLATES.map((tpl) => {
                const active = config.template === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        template: tpl.id,
                      }))
                    }
                    className={`text-left p-3.5 rounded-xl border-2 flex items-center gap-3 transition-all ${
                      active
                        ? "border-brand-600 bg-brand-50/60"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl ${tpl.swatchBg} flex items-center justify-center shrink-0`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full ${tpl.swatchAccent}`} />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-900">{tpl.name}</p>
                      <p className="text-xs text-slate-500">{tpl.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TEXTOS, PRECIO EN PESOS Y CONTACTO */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-slate-900">
              3. Textos, precio en pesos y tu contacto
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Título del producto
                </label>
                <input
                  type="text"
                  maxLength={65}
                  value={config.title}
                  onChange={(e) => setConfig((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ej: Combo Burger Doble + Papas"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detalle corto (opcional)
                </label>
                <input
                  type="text"
                  maxLength={70}
                  value={config.subtitle}
                  onChange={(e) => setConfig((p) => ({ ...p, subtitle: e.target.value }))}
                  placeholder="Ej: Talles 36 al 44 · Envíos en el día"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Precio en pesos ARS ($ ...)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={config.price}
                  onChange={(e) => setConfig((p) => ({ ...p, price: e.target.value }))}
                  placeholder="Ej: 15900"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Precio anterior tachado (opcional)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={config.oldPrice}
                  onChange={(e) => setConfig((p) => ({ ...p, oldPrice: e.target.value }))}
                  placeholder="Ej: 19900 (dejá vacío para ocultar)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              {/* Etiqueta promocional */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Etiqueta promocional
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {PROMO_TAG_PRESETS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, promoTag: tag }))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                        config.promoTag.toLowerCase() === tag.toLowerCase()
                          ? "bg-brand-600 text-white border-brand-600"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, promoTag: "" }))}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white text-slate-500 border border-slate-200 hover:bg-slate-50"
                  >
                    Sin etiqueta
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={28}
                  value={config.promoTag}
                  onChange={(e) => setConfig((p) => ({ ...p, promoTag: e.target.value }))}
                  placeholder="O escribí tu propia etiqueta (ej: 3 cuotas sin interés)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tu WhatsApp abajo
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={config.whatsapp}
                  onChange={(e) => setConfig((p) => ({ ...p, whatsapp: e.target.value }))}
                  placeholder="Ej: 11 5555-4444"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tu @instagram abajo
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={config.instagram}
                  onChange={(e) => setConfig((p) => ({ ...p, instagram: e.target.value }))}
                  placeholder="Ej: @mitienda.ar"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {!flyersUnlimited && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>¿Ya compraste un pack en FotoVenta IA?</span>
                <button
                  type="button"
                  onClick={openRecoverModal}
                  className="inline-flex items-center gap-1 font-bold text-brand-700 hover:text-brand-800"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Activar mis Flyers ilimitados
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FlyersPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-16 text-center text-slate-500">
          Cargando creador de flyers...
        </div>
      }
    >
      <FlyersEditorContent />
    </Suspense>
  );
}
