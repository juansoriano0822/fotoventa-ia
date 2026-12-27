"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, RefreshCw, X } from "lucide-react";
import { useAppStore } from "@/lib/app-store";

export function RecoverCreditsModal() {
  const {
    recoverModalOpen,
    closeRecoverModal,
    email: savedEmail,
    recoverAccountByEmail,
  } = useAppStore();

  const [emailInput, setEmailInput] = useState(savedEmail || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!recoverModalOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await recoverAccountByEmail(emailInput);
      if (!res.found) {
        setError(
          res.message ||
            "No encontramos créditos asociados a ese email. Revisá si compraste con otro correo."
        );
      } else {
        setSuccessMsg(
          `¡Listo! Sincronizamos tu cuenta: tenés ${res.aiCredits ?? 0} ${
            res.aiCredits === 1 ? "crédito IA" : "créditos IA"
          }${res.flyersUnlimited ? " y Flyers ilimitados activos" : ""}.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No pudimos consultar tu cuenta."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recover-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 relative">
        <button
          type="button"
          onClick={closeRecoverModal}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Cerrar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h2
              id="recover-modal-title"
              className="font-display font-bold text-lg text-slate-900"
            >
              Ya compré / Recuperar créditos
            </h2>
            <p className="text-xs text-slate-500">
              Sincronizá tus fotos IA y Flyers ilimitados entre celular y PC
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-4 leading-relaxed">
          Ingresá el email que usaste al comprar tu pack en Mercado Pago (o al activar
          tu prueba gratis). No necesitás contraseña.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="recover-email"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tu correo electrónico
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="recover-email"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="tutienda@gmail.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-bold transition-colors"
            >
              {loading ? "Buscando cuenta..." : "Sincronizar mis créditos"}
            </button>
            <button
              type="button"
              onClick={closeRecoverModal}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
            >
              Cerrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
