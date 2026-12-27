"use client";

import { Download, Monitor, Share, Smartphone, X } from "lucide-react";
import { useAppStore } from "@/lib/app-store";

export function InstallAppModal() {
  const {
    installModalOpen,
    closeInstallModal,
    canNativeInstall,
    isIosDevice,
    triggerPwaInstall,
  } = useAppStore();

  if (!installModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 relative">
        <button
          type="button"
          onClick={closeInstallModal}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Cerrar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h2
              id="install-modal-title"
              className="font-display font-bold text-lg text-slate-900"
            >
              Instalar FotoVenta IA
            </h2>
            <p className="text-xs text-slate-500">
              Usala como App en tu pantalla de inicio (celular o PC)
            </p>
          </div>
        </div>

        {canNativeInstall && (
          <button
            type="button"
            onClick={() => void triggerPwaInstall()}
            className="w-full mb-4 py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Instalar ahora en 1 clic
          </button>
        )}

        <div className="space-y-3 text-sm text-slate-600">
          {isIosDevice ? (
            <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-200 text-slate-800">
              <div className="flex items-center gap-2 font-bold mb-1.5">
                <Share className="w-4 h-4 text-brand-600" />
                En iPhone / iPad (Safari):
              </div>
              <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                <li>
                  Tocá el botón <strong>Compartir</strong> (cuadrado con flecha hacia
                  arriba) en la barra inferior de Safari.
                </li>
                <li>
                  Deslizá hacia abajo y tocá <strong>«Agregar a inicio»</strong>.
                </li>
                <li>
                  Confirmá en <strong>Agregar</strong> y listo: aparece el ícono de
                  FotoVenta IA en tu pantalla.
                </li>
              </ol>
            </div>
          ) : (
            <>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 font-bold text-slate-900 mb-1">
                  <Smartphone className="w-4 h-4 text-brand-600" />
                  En Android (Chrome):
                </div>
                <p className="text-xs leading-relaxed">
                  Tocá el menú de los 3 puntitos (<strong>⋮</strong>) arriba a la derecha y
                  elegí <strong>«Instalar aplicación»</strong> o{" "}
                  <strong>«Agregar a la pantalla principal»</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 font-bold text-slate-900 mb-1">
                  <Share className="w-4 h-4 text-brand-600" />
                  En iPhone / iPad (Safari):
                </div>
                <p className="text-xs leading-relaxed">
                  Tocá el ícono <strong>Compartir</strong> abajo y seleccioná{" "}
                  <strong>«Agregar a inicio»</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 font-bold text-slate-900 mb-1">
                  <Monitor className="w-4 h-4 text-brand-600" />
                  En PC / Notebook (Chrome o Edge):
                </div>
                <p className="text-xs leading-relaxed">
                  Hacé clic en el ícono de <strong>instalar</strong> a la derecha de la
                  barra de direcciones para abrir FotoVenta IA como programa de escritorio.
                </p>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={closeInstallModal}
          className="w-full mt-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
