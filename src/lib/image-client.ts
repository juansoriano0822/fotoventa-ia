"use client";

/**
 * Redimensiona y comprime fotos grandes del celular (ej. 12MP / 8MB) a un máximo de 1600px
 * manteniendo nitidez comercial para subir rapidísimo incluso con datos móviles 4G.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 1600,
  quality = 0.9
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No pudimos leer el archivo seleccionado."));
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      const img = new Image();
      img.onerror = () => reject(new Error("La imagen está dañada o el formato no es válido."));
      img.onload = () => {
        const { width, height } = img;
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Si ya es PNG con posible transparencia y pesa poco, preservamos PNG; si no, JPEG nítido
        const isPng = file.type === "image/png" && file.size < 2_500_000;
        const outputMime = isPng ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(outputMime, quality));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Carga una imagen local pública (ej. /examples/demo-zapatilla.jpg) y la convierte
 * en Data URL JPEG lista para enviar al Estudio IA con 1 clic.
 */
export async function loadPublicImageAsDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("No pudimos cargar la foto de ejemplo.");
  }
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No pudimos leer la foto de ejemplo."));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export function triggerFileDownload(urlOrDataUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.href = urlOrDataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
