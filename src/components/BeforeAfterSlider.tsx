"use client";

import React, { useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  aspectRatio?: "1:1" | "9:16";
  isTransparent?: boolean;
}

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  aspectRatio = "1:1",
  isTransparent = false,
}: BeforeAfterSliderProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [percent, setPercent] = useState(50);
  const [dragging, setDragging] = useState(false);

  function updateFromClientX(clientX: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setPercent(Math.max(4, Math.min(96, raw)));
  }

  return (
    <div className="space-y-2.5">
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 select-none touch-none cursor-ew-resize mx-auto ${
          isTransparent ? "bg-checkerboard" : "bg-white"
        } ${
          aspectRatio === "9:16"
            ? "aspect-[9/16] max-w-[340px]"
            : "aspect-square max-w-[520px]"
        }`}
      >
        {/* Después (Resultado IA) */}
        <img
          src={afterUrl}
          alt={
            isTransparent
              ? "Producto recortado sin fondo (PNG transparente)"
              : "Resultado profesional con IA"
          }
          className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${
            isTransparent ? "bg-transparent" : "bg-white"
          }`}
        />

        {/* Antes (Foto original) recortada por porcentaje */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        >
          <img
            src={beforeUrl}
            alt="Foto original casera"
            className="w-full h-full object-contain bg-slate-100"
          />
        </div>

        {/* Etiquetas */}
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[11px] font-bold pointer-events-none">
          Original
        </span>
        <span
          className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-white text-[11px] font-bold pointer-events-none ${
            isTransparent ? "bg-emerald-600" : "bg-brand-600"
          }`}
        >
          {isTransparent ? "PNG Transparente" : "FotoVenta IA"}
        </span>

        {/* Línea divisoria + handle */}
        <div
          className="absolute inset-y-0 w-0.5 bg-white shadow-md pointer-events-none"
          style={{ left: `${percent}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white border-2 border-brand-600 shadow-lg flex items-center justify-center text-brand-600">
            <MoveHorizontal className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Accesos rápidos para comparar con un toque en celular */}
      <div className="flex items-center justify-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setPercent(95)}
          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
        >
          Ver Original
        </button>
        <button
          type="button"
          onClick={() => setPercent(50)}
          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
        >
          50 / 50
        </button>
        <button
          type="button"
          onClick={() => setPercent(5)}
          className="px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold"
        >
          {isTransparent ? "Ver Sin Fondo" : "Ver Resultado IA"}
        </button>
      </div>
    </div>
  );
}
