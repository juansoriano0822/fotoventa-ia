"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  CreditCard,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  CREDIT_PACKS,
  formatArs,
  getPricePerPhotoArs,
  PACK_MAP,
  PackId,
} from "@/lib/pricing";
import { useAppStore } from "@/lib/app-store";

function PreciosContent() {
  const searchParams = useSearchParams();
  const {
    userId,
    email: savedEmail,
    aiCredits,
    flyersUnlimited,
    setEmailLocal,
    applyServerSnapshot,
    openRecoverModal,
  } = useAppStore();

  const [buyerEmail, setBuyerEmail] = useState("");
  const [selectedPack, setSelectedPack] = useState<PackId>("pack_emprendedor");
  const [loadingPack, setLoadingPack] = useState<PackId | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const qPack = searchParams.get("pack") as PackId | null;
    if (qPack && PACK_MAP[qPack]) {
      setSelectedPack(qPack);
    }
  }, [searchParams]);

  useEffect(() => {
    if (savedEmail && !buyerEmail) {
      setBuyerEmail(savedEmail);
    }
  }, [savedEmail, buyerEmail]);

  async function handleCheckout(packId: PackId) {
    setError(null);
    const cleanEmail = buyerEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(
        "Ingresá tu email arriba antes de pagar para vincular los créditos a tu cuenta y recuperarlos en tu celular o PC."
      );
      return;
    }

    setEmailLocal(cleanEmail);
    setLoadingPack(packId);

    try {
      const res = await fetch("/api/mercadopago/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packId,
          userId,
          email: cleanEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "No pudimos iniciar Mercado Pago.");
        return;
      }

      if (data.canonicalUserId && data.canonicalUserId !== userId) {
        applyServerSnapshot({
          userId: data.canonicalUserId,
          email: cleanEmail,
        });
      }

      const redirectUrl = data.initPoint || data.sandboxInitPoint;
      if (!redirectUrl) {
        setError("Mercado Pago no devolvió un enlace de pago válido.");
        return;
      }

      window.location.href = redirectUrl;
    } catch {
      setError("Error de conexión al iniciar el pago con Mercado Pago.");
    } finally {
      setLoadingPack(null);
    }
  }

  return (
    <div className="max-w-6xl w-full mx-auto px-4 py-6 sm:py-12 overflow-x-hidden">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold">
          <CreditCard className="w-3.5 h-3.5" />
          Pagos en Pesos Argentinos (ARS) · Mercado Pago Checkout Pro
        </span>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-900 mt-3">
          Elegí tu pack de fotos IA + Flyers ilimitados
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2">
          Sin suscripciones ni débitos sorpresa. Pagás una sola vez en pesos y tus fotos IA no
          vencen nunca.
        </p>
      </div>

      {/* Estado actual y barra de email */}
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-5 mb-8 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800">
            Tu saldo actual: <span className="text-brand-600">{aiCredits} fotos IA</span>
            {flyersUnlimited ? " · Flyers ilimitados activos" : ""}
          </span>
          <button
            type="button"
            onClick={openRecoverModal}
            className="inline-flex items-center gap-1 font-bold text-brand-700 hover:text-brand-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Ya compré / Recuperar créditos
          </button>
        </div>

        <div>
          <label
            htmlFor="checkout-email"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Email donde acreditamos tu pack (te sirve para usar tus créditos en celular y PC)
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="checkout-email"
              type="email"
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              placeholder="tucomercio@gmail.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Tarjetas de Packs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {CREDIT_PACKS.map((pack) => {
          const isSelected = selectedPack === pack.id;
          const isLoading = loadingPack === pack.id;
          return (
            <div
              key={pack.id}
              onClick={() => setSelectedPack(pack.id)}
              className={`rounded-2xl p-6 flex flex-col justify-between border-2 transition-all cursor-pointer ${
                pack.highlight
                  ? "bg-slate-900 text-white border-brand-500 shadow-lg"
                  : isSelected
                  ? "bg-white text-slate-900 border-brand-500 shadow-sm"
                  : "bg-white text-slate-900 border-slate-200 hover:border-slate-300"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h2 className="font-display font-extrabold text-xl">{pack.title}</h2>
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
                    ARS
                  </span>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg mb-5 ${
                    pack.highlight
                      ? "bg-brand-500/20 text-brand-300"
                      : "bg-brand-50 text-brand-700"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {pack.credits} fotos IA ({formatArs(getPricePerPhotoArs(pack))} c/u) +
                  Flyers ilimitados
                </div>

                <ul className="space-y-2.5 text-sm mb-6">
                  {pack.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          pack.highlight ? "text-emerald-400" : "text-emerald-600"
                        }`}
                      />
                      <span
                        className={pack.highlight ? "text-slate-200" : "text-slate-700"}
                      >
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={Boolean(loadingPack)}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleCheckout(pack.id);
                }}
                className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${
                  pack.highlight
                    ? "bg-brand-500 hover:bg-brand-600 text-white"
                    : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Abriendo Mercado Pago...
                  </>
                ) : (
                  <>Pagar {formatArs(pack.priceArs)} con Mercado Pago</>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Medios de pago y garantías */}
      <div className="mt-10 bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-900">Pago protegido por Mercado Pago</p>
            <p className="text-xs text-slate-600 mt-0.5">
              Acepta dinero en cuenta, transferencia, tarjeta de débito, crédito y efectivo
              (Rapipago / Pago Fácil).
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-900">Acreditación automática</p>
            <p className="text-xs text-slate-600 mt-0.5">
              Apenas se aprueba el pago, tus fotos IA y los Flyers ilimitados se activan al
              instante en tu cuenta.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <RefreshCw className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-900">Usalo en celular y computadora</p>
            <p className="text-xs text-slate-600 mt-0.5">
              Sin contraseñas: tocá «Ya compré / Recuperar créditos» con tu email en cualquier
              dispositivo.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PreciosPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-16 text-center text-slate-500">
          Cargando packs en pesos...
        </div>
      }
    >
      <PreciosContent />
    </Suspense>
  );
}
