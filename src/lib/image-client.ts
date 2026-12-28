"use client";

/**
 * Redimensiona y comprime fotos grandes del celular (ej. 12MP / 8MB) a un máximo de 1600px
 * manteniendo nitidez comercial para subir rapidísimo incluso con datos móviles 4G.
 * Preserva siempre el canal alfa de archivos PNG (ej. recortes sin-fondo).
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
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Si el archivo es PNG preservamos PNG para nunca destruir transparencias (sin-fondo)
        const isPng = file.type === "image/png" || /\.png$/i.test(file.name);
        const outputMime = isPng ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(outputMime, quality));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Detecta en el navegador (< 2 ms) si una imagen cargada tiene canal alfa transparente real
 * (como los PNG generados con el estilo `sin-fondo`), para renderizarla sin deformación
 * sobre el fondo limpio del flyer.
 */
export function detectImageHasTransparency(img: HTMLImageElement): boolean {
  try {
    const sampleSize = 48;
    const canvas = document.createElement("canvas");
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.clearRect(0, 0, sampleSize, sampleSize);
    ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

    let transparentPixels = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 240) {
        transparentPixels++;
      }
    }
    // Al menos ~2% de píxeles transparentes (evita falsos positivos de 1 píxel)
    return transparentPixels >= 40;
  } catch {
    return false;
  }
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
