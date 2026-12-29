"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Download,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Mail,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  ASPECT_RATIOS,
  AspectRatioId,
  DEMO_SAMPLE_PHOTOS,
  DemoSamplePhoto,
  resolveStudioStyleId,
  STUDIO_STYLES,
  STUDIO_STYLE_MAP,
  StudioStyleId,
} from "@/lib/studio-styles";
import { useAppStore } from "@/lib/app-store";
import { computeBrowserFingerprint } from "@/lib/browser-fingerprint";
import {
  compressImageFileToDataUrl,
  dataUrlToBlob,
  loadPublicImageAsDataUrl,
  triggerFileDownload,
} from "@/lib/image-client";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";

interface GeneratedPreview {
  id: string;
  imageDataUrl: string;
  remoteImageUrl: string;
  style: StudioStyleId;
  aspectRatio: AspectRatioId;
  width: number;
  height: number;
  isTrial: boolean;
  isTransparent: boolean;
}

function EstudioIaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const {
    hydrated,
    userId,
    email: savedEmail,
    aiCredits,
    usedFreeTrial,
    generations,
    setEmailLocal,
    setPendingFlyerImage,
    applyServerSnapshot,
    addLocalGeneration,
    openRecoverModal,
  } = useAppStore();

  const [sourceDataUrl, setSourceDataUrl] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string>("");
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [styleId, setStyleId] = useState<StudioStyleId>("mercado_libre");
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>("1:1");

  // Estado prueba gratuita
  const [trialEmail, setTrialEmail] = useState("");
  const [trialQuota, setTrialQuota] = useState<{
    remainingToday: number;
    limit: number;
    otpRequired: boolean;
  } | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otpToken, setOtpToken] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);

  // Estado generación
  const [generating, setGenerating] = useState(false);
  const [progressStage, setProgressStage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedPreview | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Leer estilo sugerido desde query param (?estilo=...)
  useEffect(() => {
    const resolved = resolveStudioStyleId(searchParams.get("estilo"));
    if (resolved) {
      setStyleId(resolved);
    }
  }, [searchParams]);

  // Pre-cargar email guardado
  useEffect(() => {
    if (savedEmail && !trialEmail) {
      setTrialEmail(savedEmail);
    }
  }, [savedEmail, trialEmail]);

  // Consultar cupo diario de pruebas gratuitas (70/día)
  useEffect(() => {
    fetch("/api/studio/trial-status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.remainingToday === "number") {
          setTrialQuota({
            remainingToday: data.remainingToday,
            limit: data.limit ?? 70,
            otpRequired: Boolean(data.otpRequired),
          });
        }
      })
      .catch(() => {});
  }, []);

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Seleccioná una imagen válida (JPG, PNG o WEBP).");
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file, 1600, 0.9);
      setSourceDataUrl(compressed);
      setSourceFileName(file.name);
      setActiveSampleId(null);
      setResult(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No pudimos leer esa imagen."
      );
    }
  }

  async function handleSelectDemoSample(sample: DemoSamplePhoto) {
    setError(null);
    setLoadingSampleId(sample.id);
    try {
      const dataUrl = await loadPublicImageAsDataUrl(sample.imageUrl);
      setSourceDataUrl(dataUrl);
      setSourceFileName(`Foto de ejemplo: ${sample.label}`);
      setActiveSampleId(sample.id);
      setStyleId(sample.recommendedStyle);
      setResult(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No pudimos cargar la foto de ejemplo."
      );
    } finally {
      setLoadingSampleId(null);
    }
  }

  async function handleSendOtp() {
    setError(null);
    setSendingOtp(true);
    try {
      const fp = computeBrowserFingerprint();
      const res = await fetch("/api/studio/trial-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trialEmail,
          fingerprint: fp,
          userId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "No pudimos validar tu correo.");
        return;
      }
      if (data.otpRequired && data.otpToken) {
        setOtpToken(data.otpToken);
        setOtpSent(true);
      } else {
        setOtpSent(false);
      }
    } catch {
      setError("Error de conexión al enviar el código.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleGenerate(mode: "paid" | "trial") {
    if (!sourceDataUrl) {
      setError("Primero subí una foto de tu producto o tocá una foto de ejemplo.");
      return;
    }

    if (mode === "trial") {
      if (!trialEmail.trim() || !trialEmail.includes("@")) {
        setError("Ingresá tu email real para activar tu prueba gratuita con descarga.");
        return;
      }
      if (trialQuota?.otpRequired && !otpSent) {
        await handleSendOtp();
        return;
      }
      if (trialQuota?.otpRequired && otpCode.trim().length !== 6) {
        setError("Ingresá el código de 6 dígitos que enviamos a tu email.");
        return;
      }
    }

    setError(null);
    setGenerating(true);
    setProgressStage("1/2 Aislando el producto principal y limpiando el fondo con IA...");

    const stageTimer = setTimeout(() => {
      setProgressStage(
        styleId === "sin-fondo"
          ? "2/2 Generando recorte limpio con fondo transparente real (.PNG)..."
          : styleId === "mercado_libre"
          ? "2/2 Perfeccionando fondo blanco puro #FFFFFF (1200×1200) y sombra natural..."
          : "2/2 Integrando el producto en el escenario con luz y sombras reales..."
      );
    }, 3500);

    try {
      const fingerprint = mode === "trial" ? computeBrowserFingerprint() : "";
      const res = await fetch("/api/studio/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: sourceDataUrl,
          style: styleId,
          aspectRatio,
          mode,
          userId,
          ...(mode === "trial"
            ? {
                email: trialEmail.trim().toLowerCase(),
                fingerprint,
                otpCode: otpCode.trim(),
                otpToken,
              }
            : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "No pudimos generar la foto. Intentá nuevamente.");
        return;
      }

      if (mode === "trial") {
        setEmailLocal(trialEmail);
      }

      const generated: GeneratedPreview = {
        id: data.generationId || `gen-${Date.now()}`,
        imageDataUrl: data.imageDataUrl,
        remoteImageUrl: data.remoteImageUrl || data.imageDataUrl,
        style: styleId,
        aspectRatio,
        width: data.width || (aspectRatio === "9:16" ? 1080 : 1200),
        height: data.height || (aspectRatio === "9:16" ? 1920 : 1200),
        isTrial: Boolean(data.isTrial),
        isTransparent:
          Boolean(data.isTransparent) ||
          styleId === "sin-fondo" ||
          String(data.imageDataUrl || "").startsWith("data:image/png"),
      };

      setResult(generated);

      applyServerSnapshot({
        userId: data.userId || userId,
        email:
          data.email || (mode === "trial" ? trialEmail.trim().toLowerCase() : undefined),
        aiCredits: typeof data.aiCredits === "number" ? data.aiCredits : aiCredits,
        ...(mode === "trial" ? { usedFreeTrial: true } : {}),
      });

      addLocalGeneration({
        id: generated.id,
        style: generated.style,
        aspectRatio: generated.aspectRatio,
        imageUrl: generated.imageDataUrl,
        createdAt: new Date().toISOString(),
        isTrial: generated.isTrial,
      });

      if (mode === "trial" && trialQuota) {
        setTrialQuota({
          ...trialQuota,
          remainingToday: Math.max(0, trialQuota.remainingToday - 1),
        });
      }
    } catch {
      setError(
        "Ocurrió un error de conexión al procesar la foto. Tu crédito no fue descontado."
      );
    } finally {
      clearTimeout(stageTimer);
      setGenerating(false);
      setProgressStage("");
    }
  }

  function handleDownloadResult() {
    if (!result) return;
    const isPng =
      result.isTransparent || result.imageDataUrl.startsWith("data:image/png");
    const ext = isPng ? "png" : "jpg";
    const filename = `fotoventa-${result.style}-${result.aspectRatio.replace(":", "x")}.${ext}`;
    triggerFileDownload(result.imageDataUrl, filename);
  }

  function handleSendToFlyers(imageUrl: string) {
    setPendingFlyerImage(imageUrl);
    router.push("/flyers");
  }

  async function handleShareResult() {
    if (!result) return;
    try {
      const blob = await dataUrlToBlob(result.imageDataUrl);
      const isPng =
        result.isTransparent || blob.type === "image/png";
      const file = new File(
        [blob],
        `fotoventa-${result.style}.${isPng ? "png" : "jpg"}`,
        {
          type: isPng ? "image/png" : blob.type || "image/jpeg",
        }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Foto creada con FotoVenta IA",
          files: [file],
        });
        return;
      }
    } catch {
      // Fallback a descarga directa
    }
    handleDownloadResult();
  }

  const canUsePaidCredits = hydrated && aiCredits > 0;
  const canUseFreeTrial = hydrated && aiCredits === 0 && !usedFreeTrial;

  return (
    <div className="max-w-6xl w-full mx-auto px-4 py-6 sm:py-10 overflow-x-hidden">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            Estudio Fotográfico con IA · fal.ai
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-slate-900 mt-1">
            Fotos profesionales de tu producto en 1 clic
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Subí la foto del celular (o probá con una foto de ejemplo), elegí el estilo y
            descargala lista para vender.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openRecoverModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700"
          >
            <RefreshCw className="w-4 h-4 text-slate-500 shrink-0" />
            Ya compré / Recuperar
          </button>
          <Link
            href="/precios"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs sm:text-sm font-bold"
          >
            Cargar pack
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA: Controles 3 pasos */}
        <div className="lg:col-span-6 min-w-0 space-y-5">
          {/* PASO 1: SUBIR FOTO + PROBAR CON FOTO DE EJEMPLO */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-slate-900">
                1. Subí la foto de tu producto
              </h2>
              {sourceDataUrl && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 shrink-0"
                >
                  Cambiar foto
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleFileSelected(e.target.files?.[0]);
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
                void handleFileSelected(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            {!sourceDataUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                className={`border-2 border-dashed rounded-2xl p-5 sm:p-7 text-center transition-colors ${
                  dragOver
                    ? "border-brand-500 bg-brand-50"
                    : "border-slate-300 bg-slate-50 hover:border-brand-400"
                }`}
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mb-3">
                  <ImagePlus className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <p className="font-bold text-slate-900 text-sm sm:text-base">
                  Elegí una foto de tu galería o sacala directo con la cámara
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Ropa, zapatillas, comida, mates, electrónica, cosmética o herramientas
                  (JPG, PNG, WEBP)
                </p>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    Elegir de galería
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    Sacar foto con cámara
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <img
                  src={sourceDataUrl}
                  alt="Producto subido"
                  className="w-20 h-20 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {sourceFileName || "Foto cargada"}
                  </p>
                  <p className="text-xs text-emerald-700 font-semibold mt-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Lista para procesar con IA</span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
                    >
                      <Upload className="w-3.5 h-3.5 shrink-0" />
                      Elegir de galería
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700 underline"
                    >
                      <Camera className="w-3.5 h-3.5 shrink-0" />
                      Sacar foto con cámara
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Botones rápidos: Probar con foto de ejemplo (Zapatilla, Mate, Hamburguesa) */}
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700 mb-2">
                ¿No tenés una foto a mano? Probar con foto de ejemplo en 1 clic:
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_SAMPLE_PHOTOS.map((sample) => {
                  const selected = activeSampleId === sample.id;
                  const loading = loadingSampleId === sample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      disabled={Boolean(loadingSampleId) || generating}
                      onClick={() => void handleSelectDemoSample(sample)}
                      className={`p-2 rounded-xl border text-left transition-all flex flex-col items-center text-center gap-1.5 min-w-0 ${
                        selected
                          ? "border-brand-600 bg-brand-50 ring-1 ring-brand-500"
                          : "border-slate-200 bg-slate-50 hover:bg-white hover:border-brand-300"
                      }`}
                    >
                      <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-white border border-slate-200">
                        <img
                          src={sample.imageUrl}
                          alt={`Foto casera de ejemplo: ${sample.label}`}
                          className="w-full h-full object-cover"
                        />
                        {loading && (
                          <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                            <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 w-full">
                        <span className="block text-xs font-bold text-slate-900 truncate">
                          {sample.label}
                        </span>
                        <span className="block text-[10px] text-slate-500 truncate">
                          {sample.subtitle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* PASO 2: ELEGIR ESTILO EN 1 CLIC */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <h2 className="font-display font-bold text-base text-slate-900 mb-3">
              2. Elegí el estilo en 1 clic
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STUDIO_STYLES.map((style) => {
                const selected = styleId === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setStyleId(style.id)}
                    className={`text-left rounded-xl p-3 border-2 transition-all flex items-start gap-3 min-w-0 ${
                      selected
                        ? "border-brand-600 bg-brand-50/60"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <img
                      src={style.previewImage}
                      alt={style.previewAlt}
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 mb-1">
                        {style.badge}
                      </span>
                      <p className="font-bold text-sm text-slate-900 leading-tight">
                        {style.name}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 leading-snug line-clamp-2">
                        {style.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PASO 3: FORMATO DE SALIDA */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <h2 className="font-display font-bold text-base text-slate-900 mb-3">
              3. Formato de salida
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {ASPECT_RATIOS.map((ratio) => {
                const selected = aspectRatio === ratio.id;
                return (
                  <button
                    key={ratio.id}
                    type="button"
                    onClick={() => setAspectRatio(ratio.id)}
                    className={`text-left rounded-xl p-3 sm:p-3.5 border-2 transition-all min-w-0 ${
                      selected
                        ? "border-brand-600 bg-brand-50/60"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`inline-block rounded border-2 shrink-0 ${
                          selected ? "border-brand-600 bg-brand-100" : "border-slate-400"
                        } ${ratio.id === "1:1" ? "w-5 h-5" : "w-3.5 h-6"}`}
                      />
                      <span className="font-bold text-sm text-slate-900 truncate">
                        {ratio.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      {ratio.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PANEL DE ACCIÓN (CRÉDITOS / PRUEBA GRATUITA BLINDADA) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {canUsePaidCredits ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                    Créditos disponibles:{" "}
                    <strong className="text-slate-900">{aiCredits}</strong>
                  </span>
                  <span className="text-emerald-700 font-semibold">
                    Descarga directa en alta definición
                  </span>
                </div>
                <button
                  type="button"
                  disabled={generating || !sourceDataUrl}
                  onClick={() => void handleGenerate("paid")}
                  className="w-full py-3.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      Procesando tu foto...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 shrink-0" />
                      Generar Foto Profesional (1 crédito)
                    </>
                  )}
                </button>
              </div>
            ) : canUseFreeTrial ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    1 Prueba Gratis con descarga incluida
                  </span>
                  {trialQuota && (
                    <span className="text-xs text-slate-500 font-medium">
                      Cupo hoy: {trialQuota.remainingToday}/{trialQuota.limit} disponibles
                    </span>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="trial-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Ingresá tu email para activar tu foto gratuita (sin registro ni clave)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="trial-email"
                      type="email"
                      value={trialEmail}
                      onChange={(e) => {
                        setTrialEmail(e.target.value);
                        setOtpSent(false);
                      }}
                      placeholder="tucomercio@gmail.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Usá un email real (no admite correos descartables ni alias con «+»).
                  </p>
                </div>

                {trialQuota?.otpRequired && otpSent && (
                  <div>
                    <label
                      htmlFor="trial-otp"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Código de 6 dígitos enviado a tu email
                    </label>
                    <input
                      id="trial-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-center font-mono text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                )}

                <button
                  type="button"
                  disabled={generating || sendingOtp || !sourceDataUrl}
                  onClick={() => void handleGenerate("trial")}
                  className="w-full py-3.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors"
                >
                  {generating || sendingOtp ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      {sendingOtp ? "Enviando código..." : "Procesando tu foto gratis..."}
                    </>
                  ) : trialQuota?.otpRequired && !otpSent ? (
                    <>
                      <Mail className="w-5 h-5 shrink-0" />
                      Enviar código y generar foto gratis
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 shrink-0" />
                      Generar 1 Foto IA Gratis (con descarga)
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-3 text-center py-2">
                <p className="font-display font-bold text-base text-slate-900">
                  Ya usaste tu foto gratuita de prueba
                </p>
                <p className="text-sm text-slate-600">
                  Cargá el <strong>Pack Prueba (10 fotos IA + Flyers ilimitados)</strong> por{" "}
                  <strong>$2.900 ARS</strong> con Mercado Pago y seguí renovando tu catálogo.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <Link
                    href="/precios"
                    className="flex-1 py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm"
                  >
                    Ver Packs en Pesos (ARS)
                  </Link>
                  <button
                    type="button"
                    onClick={openRecoverModal}
                    className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm"
                  >
                    Ya compré / Recuperar
                  </button>
                </div>
              </div>
            )}

            {generating && progressStage && (
              <div className="p-3 rounded-xl bg-brand-50 border border-brand-200 text-xs text-brand-800 font-semibold flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{progressStage}</span>
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA DERECHA: Vista previa y resultado */}
        <div className="lg:col-span-6 min-w-0 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display font-bold text-base text-slate-900">
                {result ? "Resultado listo para publicar" : "Vista previa del estudio"}
              </h2>
              {result && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold shrink-0">
                  {result.width}×{result.height} px
                </span>
              )}
            </div>

            {result && sourceDataUrl ? (
              <div className="space-y-5">
                <BeforeAfterSlider
                  beforeUrl={sourceDataUrl}
                  afterUrl={result.imageDataUrl}
                  aspectRatio={result.aspectRatio}
                  isTransparent={result.isTransparent}
                />

                {result.isTransparent && (
                  <p className="text-xs text-center text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 font-medium">
                    La cuadrícula solo indica transparencia en pantalla: el archivo descargado
                    es un <strong>.PNG con fondo transparente real</strong> listo para Canva,
                    flyers o historias.
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadResult}
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    {result.isTransparent ? "Descargar PNG Transparente" : "Descargar Foto"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSendToFlyers(result.imageDataUrl)}
                    className="py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <LayoutTemplate className="w-4 h-4 shrink-0" />
                    Armar Flyer con esta foto
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleShareResult()}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  Compartir por WhatsApp / Redes
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 min-h-[320px] sm:min-h-[360px] flex flex-col items-center justify-center p-5 sm:p-6 text-center">
                {sourceDataUrl ? (
                  <div className="space-y-4 w-full">
                    <img
                      src={sourceDataUrl}
                      alt="Vista previa original"
                      className="max-h-[320px] max-w-full mx-auto rounded-xl object-contain bg-white border border-slate-200 p-2"
                    />
                    <p className="text-xs text-slate-600">
                      Estilo seleccionado:{" "}
                      <strong className="text-slate-900">
                        {STUDIO_STYLE_MAP[styleId].name}
                      </strong>{" "}
                      · Formato <strong className="text-slate-900">{aspectRatio}</strong>
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                      <Sparkles className="w-8 h-8" />
                    </div>
                    <p className="font-display font-bold text-slate-800">
                      Acá vas a ver el Antes y Después interactivo
                    </p>
                    <p className="text-xs text-slate-500 max-w-sm mt-1.5 leading-relaxed">
                      Subí una foto casera o tocá uno de los ejemplos (Zapatilla, Mate o
                      Hamburguesa) y la IA coloca el producto en el estilo elegido.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Historial reciente de la cuenta */}
          {generations.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
              <h3 className="font-display font-bold text-sm text-slate-900 mb-3">
                Tus fotos generadas recientemente
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {generations.slice(0, 6).map((gen) => {
                  const isPngGen =
                    gen.style === "sin-fondo" ||
                    gen.imageUrl.startsWith("data:image/png");
                  return (
                    <div
                      key={gen.id}
                      className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col min-w-0"
                    >
                      <div
                        className={`aspect-square p-1.5 ${
                          isPngGen ? "bg-checkerboard" : "bg-white"
                        }`}
                      >
                        <img
                          src={gen.imageUrl}
                          alt={`Foto ${gen.style}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="p-2 flex items-center justify-between gap-1 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() =>
                            triggerFileDownload(
                              gen.imageUrl,
                              `fotoventa-${gen.style}.${isPngGen ? "png" : "jpg"}`
                            )
                          }
                          className="text-[11px] font-bold text-slate-700 hover:text-brand-600"
                        >
                          Descargar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendToFlyers(gen.imageUrl)}
                          className="text-[11px] font-bold text-brand-600 hover:text-brand-700"
                        >
                          Usar en Flyer →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EstudioIaPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-16 text-center text-slate-500">
          Cargando Estudio IA...
        </div>
      }
    >
      <EstudioIaContent />
    </Suspense>
  );
}
