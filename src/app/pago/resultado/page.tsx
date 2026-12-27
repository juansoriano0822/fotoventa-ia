"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  LayoutTemplate,
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { PACK_MAP, PackId } from "@/lib/pricing";
import { useAppStore } from "@/lib/app-store";

function PagoResultadoContent() {
  const searchParams = useSearchParams();
  const { applyServerSnapshot, openRecoverModal } = useAppStore();

  const statusParam = searchParams.get("status") || "";
  const packParam = searchParams.get("pack") as PackId | null;
  const paymentId =
    searchParams.get("payment_id") || searchParams.get("collection_id") || "";

  const [verifying, setVerifying] = useState(Boolean(paymentId));
  const [verifiedStatus, setVerifiedStatus] = useState<string>(statusParam);
  const [creditsAdded, setCreditsAdded] = useState<number | null>(null);
  const [totalCredits, setTotalCredits] = useState<number | null>(null);

  useEffect(() => {
    if (!paymentId) return;
    let cancelled = false;

    fetch(`/api/mercadopago/verify?payment_id=${encodeURIComponent(paymentId)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (data.status) setVerifiedStatus(data.status);
        if (data.approved) {
          if (typeof data.creditsAdded === "number") setCreditsAdded(data.creditsAdded);
          if (typeof data.aiCredits === "number") setTotalCredits(data.aiCredits);
          applyServerSnapshot({
            userId: data.userId || undefined,
            email: data.email || undefined,
            aiCredits: typeof data.aiCredits === "number" ? data.aiCredits : undefined,
            flyersUnlimited: true,
            hasPaidPurchase: true,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, [paymentId, applyServerSnapshot]);

  const packInfo = packParam ? PACK_MAP[packParam] : undefined;
  const isApproved = verifiedStatus === "approved";
  const isPending = verifiedStatus === "pending" || verifiedStatus === "in_process";

  return (
    <div className="max-w-xl mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 text-center shadow-sm">
        {verifying ? (
          <div className="space-y-3 py-6">
            <Loader2 className="w-12 h-12 text-brand-600 animate-spin mx-auto" />
            <h1 className="font-display font-extrabold text-2xl text-slate-900">
              Confirmando tu pago en Mercado Pago...
            </h1>
            <p className="text-sm text-slate-600">
              Estamos acreditando tus créditos IA y activando tus Flyers ilimitados.
            </p>
          </div>
        ) : isApproved ? (
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
              ¡Pago aprobado! Ya tenés tu pack activo
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              {packInfo ? (
                <>
                  Acreditamos tu <strong>{packInfo.title}</strong> ({creditsAdded ?? packInfo.credits}{" "}
                  fotos IA + <strong>Flyers ilimitados</strong>).
                </>
              ) : (
                <>Tus créditos de fotos IA y tus Flyers ilimitados ya están disponibles.</>
              )}
              {typeof totalCredits === "number" && (
                <>
                  {" "}
                  Saldo actual: <strong>{totalCredits} fotos IA</strong>.
                </>
              )}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-3">
              <Link
                href="/estudio-ia"
                className="flex-1 py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Ir al Estudio IA
              </Link>
              <Link
                href="/flyers"
                className="flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <LayoutTemplate className="w-4 h-4" />
                Crear Flyers ilimitados
              </Link>
            </div>
          </div>
        ) : isPending ? (
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <Clock className="w-9 h-9" />
            </div>
            <h1 className="font-display font-extrabold text-2xl text-slate-900">
              Tu pago está pendiente de acreditación
            </h1>
            <p className="text-sm text-slate-600">
              Si pagaste en efectivo (Rapipago / Pago Fácil) o transferencia demorada, apenas
              Mercado Pago confirme el cobro acreditaremos tus créditos automáticamente en tu
              email.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={openRecoverModal}
                className="flex-1 py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm"
              >
                Comprobar con mi email
              </button>
              <Link
                href="/estudio-ia"
                className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm"
              >
                Volver al estudio
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <XCircle className="w-9 h-9" />
            </div>
            <h1 className="font-display font-extrabold text-2xl text-slate-900">
              No se completó el pago
            </h1>
            <p className="text-sm text-slate-600">
              No te preocupes, no se realizó ningún cobro. Podés reintentar con otro medio de
              pago en Mercado Pago.
            </p>
            <div className="pt-2">
              <Link
                href="/precios"
                className="inline-flex items-center justify-center py-3 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm"
              >
                Volver a Packs y Precios
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PagoResultadoPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-xl mx-auto px-4 py-16 text-center text-slate-500">
          Verificando pago...
        </div>
      }
    >
      <PagoResultadoContent />
    </Suspense>
  );
}
