"use client";

/**
 * Genera una huella liviana y estable del dispositivo/navegador (canvas + WebGL + pantalla + zona horaria)
 * que se hashea con HMAC-SHA256 en el servidor para frenar abusos de múltiples correos o modo incógnito.
 */
export function computeBrowserFingerprint(): string {
  if (typeof window === "undefined") return "ssr";

  const parts: string[] = [
    navigator.userAgent || "",
    navigator.language || "",
    String(navigator.hardwareConcurrency || ""),
    String((navigator as Navigator & { deviceMemory?: number }).deviceMemory || ""),
    `${window.screen?.width || 0}x${window.screen?.height || 0}x${window.screen?.colorDepth || 0}`,
    String(Math.round((window.devicePixelRatio || 1) * 100)),
    Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    String(navigator.maxTouchPoints || 0),
  ];

  // Firma de GPU WebGL (estable incluso en modo incógnito)
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl") as WebGLRenderingContext | null) ||
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (gl) {
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      if (dbg) {
        parts.push(String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || ""));
        parts.push(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || ""));
      }
    }
  } catch {
    // Ignorar si WebGL no está disponible
  }

  // Firma ligera de renderizado 2D
  try {
    const c = document.createElement("canvas");
    c.width = 180;
    c.height = 36;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.textBaseline = "top";
      ctx.font = "14px Arial, sans-serif";
      ctx.fillStyle = "#f97316";
      ctx.fillText("FotoVentaIA-AR-FP-v1", 4, 8);
      parts.push(c.toDataURL().slice(-48));
    }
  } catch {
    // Ignorar
  }

  const raw = parts.join("|");
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `fvfp_${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}
