import sharp from "sharp";
import {
  ASPECT_RATIO_MAP,
  AspectRatioId,
  STUDIO_STYLE_MAP,
  StudioStyleId,
} from "./studio-styles";

const MAX_IMAGE_DATA_URL_LENGTH = 10_500_000; // ~7.5MB en base64

export interface ValidationImageResult {
  valid: boolean;
  error?: string;
}

export function validateInputImageDataUrl(dataUrl: string): ValidationImageResult {
  if (!dataUrl || typeof dataUrl !== "string") {
    return { valid: false, error: "Subí una foto del producto antes de generar." };
  }

  if (dataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
    return {
      valid: false,
      error: "La imagen es demasiado pesada. Probá con una foto menor a 7 MB.",
    };
  }

  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/);
  if (!match) {
    return {
      valid: false,
      error: "Formato de imagen no soportado. Subí un archivo JPG, PNG o WEBP.",
    };
  }

  return { valid: true };
}

function getFalKey(): string {
  const key = process.env.FAL_KEY?.trim();
  if (!key) {
    throw new Error(
      "El estudio IA aún no tiene configurada la clave FAL_KEY en el servidor."
    );
  }
  return key;
}

async function callFalRun(
  modelId: string,
  payload: Record<string, unknown>,
  timeoutMs = 110_000
): Promise<Record<string, unknown>> {
  const key = getFalKey();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`https://fal.run/${modelId}`, {
      method: "POST",
      headers: {
        Authorization: `Key ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`fal.ai (${modelId}) respondió ${res.status}: ${detail.slice(0, 220)}`);
    }

    return (await res.json()) as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

export function extractFalImageUrl(data: Record<string, unknown>): string | null {
  const single = data.image as { url?: unknown } | undefined;
  if (single && typeof single.url === "string" && single.url) {
    return single.url;
  }

  const images = data.images as Array<{ url?: unknown }> | undefined;
  if (Array.isArray(images) && images[0] && typeof images[0].url === "string") {
    return images[0].url;
  }

  return null;
}

async function fetchImageBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`No pudimos descargar la imagen procesada (${res.status}).`);
  }
  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

/**
 * Compone un recorte PNG transparente sobre fondo blanco puro #FFFFFF
 * con sombra de contacto realista y dimensiones exactas (1200×1200 o 1080×1920),
 * garantizando 100% compatibilidad con las reglas de portada de Mercado Libre.
 */
export async function composeMercadoLibreWhiteStudio(
  cutoutBuffer: Buffer,
  aspectRatio: AspectRatioId
): Promise<{ buffer: Buffer; mimeType: "image/jpeg"; width: number; height: number }> {
  const target = ASPECT_RATIO_MAP[aspectRatio];
  const { width, height } = target;

  // 1. Recortar bordes transparentes vacíos alrededor del producto
  let trimmedBuf: Buffer;
  try {
    trimmedBuf = await sharp(cutoutBuffer).ensureAlpha().trim().png().toBuffer();
  } catch {
    trimmedBuf = await sharp(cutoutBuffer).ensureAlpha().png().toBuffer();
  }

  // 2. Ajustar tamaño del producto ocupando ~78% del lienzo (margen limpio tipo catálogo ML)
  const maxProductW = Math.round(width * (aspectRatio === "1:1" ? 0.78 : 0.82));
  const maxProductH = Math.round(height * (aspectRatio === "1:1" ? 0.76 : 0.64));

  const resizedProduct = await sharp(trimmedBuf)
    .resize(maxProductW, maxProductH, {
      fit: "inside",
      withoutEnlargement: false,
    })
    .png()
    .toBuffer({ resolveWithObject: true });

  const prodW = resizedProduct.info.width;
  const prodH = resizedProduct.info.height;
  const prodLeft = Math.round((width - prodW) / 2);
  // Posicionamos levemente arriba del centro para dejar respirar la sombra inferior
  const prodTop = Math.round((height - prodH) / 2 - height * 0.015);

  // 3. Sombra de contacto elíptica suave y natural debajo del producto
  const shadowCx = Math.round(width / 2);
  const shadowCy = Math.min(height - 30, prodTop + prodH - Math.round(prodH * 0.015));
  const shadowRx = Math.max(40, Math.round(prodW * 0.44));
  const shadowRy = Math.max(12, Math.round(Math.min(prodW, prodH) * 0.055));

  const shadowSvg = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="contactShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#0f172a" stop-opacity="0.24" />
          <stop offset="55%" stop-color="#0f172a" stop-opacity="0.11" />
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="ambientShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#0f172a" stop-opacity="0.10" />
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="${shadowCx}" cy="${shadowCy + 6}" rx="${Math.round(shadowRx * 1.18)}" ry="${Math.round(shadowRy * 1.45)}" fill="url(#ambientShadow)" />
      <ellipse cx="${shadowCx}" cy="${shadowCy}" rx="${shadowRx}" ry="${shadowRy}" fill="url(#contactShadow)" />
    </svg>`
  );

  // 4. Componer en lienzo blanco puro #FFFFFF (RGB 255,255,255 exacto)
  const finalBuf = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite([
      { input: shadowSvg, top: 0, left: 0 },
      { input: resizedProduct.data, top: Math.max(0, prodTop), left: Math.max(0, prodLeft) },
    ])
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .jpeg({ quality: 94, mozjpeg: true })
    .toBuffer();

  return { buffer: finalBuf, mimeType: "image/jpeg", width, height };
}

/**
 * Construye el payload correcto según el modelo de integración de escena elegido en .env
 * (soporta fal-ai/bria/product-shot, fal-ai/iclight-v2 y fal-ai/flux/dev/image-to-image).
 */
export function buildSceneModelPayload(params: {
  sceneModel: string;
  cutoutUrl: string;
  styleId: StudioStyleId;
  aspectRatio: AspectRatioId;
}): Record<string, unknown> {
  const style = STUDIO_STYLE_MAP[params.styleId];
  const ratio = ASPECT_RATIO_MAP[params.aspectRatio];
  const modelLower = params.sceneModel.toLowerCase();

  if (modelLower.includes("bria/product-shot")) {
    return {
      image_url: params.cutoutUrl,
      scene_description: style.scenePrompt,
      placement_type: "manual_placement",
      manual_placement_selection: "bottom_center",
      shot_size: ratio.briaShotSize,
      optimize_description: true,
    };
  }

  if (modelLower.includes("iclight")) {
    return {
      image_url: params.cutoutUrl,
      prompt: style.scenePrompt,
      image_size: ratio.falImageSize,
      initial_latent: "Top",
      num_inference_steps: 28,
      guidance_scale: 5,
      output_format: "jpeg",
      enable_safety_checker: true,
    };
  }

  // fal-ai/flux/dev/image-to-image u otro modelo compatible
  return {
    image_url: params.cutoutUrl,
    prompt: `${style.scenePrompt}, keep the exact product shape, labels and proportions faithfully unchanged`,
    image_size: ratio.falImageSize,
    strength: 0.72,
    guidance_scale: 3.5,
    num_images: 1,
    output_format: "jpeg",
    enable_safety_checker: true,
  };
}

export interface ProductPhotoGenerationResult {
  imageDataUrl: string;
  remoteImageUrl: string;
  cutoutUrl: string;
  width: number;
  height: number;
  pipeline: string;
}

/**
 * Pipeline completo de FotoVenta IA en fal.ai:
 * 1) Recorte automático con fal-ai/birefnet/v2
 * 2) Integración en escena elegida:
 *    - mercado_libre: composición #FFFFFF puro + sombra de contacto exacta (1200×1200 / 1080×1920)
 *    - estudio_minimalista / gastronomia / lifestyle_urbano: fal-ai/bria/product-shot (o modelo en FAL_SCENE_MODEL)
 *      + ajuste final exacto a 1200×1200 o 1080×1920
 */
export async function generateProductPhotoWithFal(params: {
  imageDataUrl: string;
  styleId: StudioStyleId;
  aspectRatio: AspectRatioId;
}): Promise<ProductPhotoGenerationResult> {
  const bgRemoveModel =
    process.env.FAL_BG_REMOVE_MODEL?.trim() || "fal-ai/birefnet/v2";
  const sceneModel =
    process.env.FAL_SCENE_MODEL?.trim() || "fal-ai/bria/product-shot";

  // Paso 1: Recorte de fondo con fal-ai/birefnet/v2
  const birefResponse = await callFalRun(bgRemoveModel, {
    image_url: params.imageDataUrl,
    model: "General Use (Light)",
  });

  const cutoutUrl = extractFalImageUrl(birefResponse);
  if (!cutoutUrl) {
    throw new Error("No pudimos recortar el fondo de la foto. Probá con otra iluminación.");
  }

  const ratio = ASPECT_RATIO_MAP[params.aspectRatio];

  // Paso 2A: Fondo Blanco Mercado Libre (#FFFFFF 100% puro + sombra de contacto suave)
  if (params.styleId === "mercado_libre") {
    const cutoutBuffer = await fetchImageBuffer(cutoutUrl);
    const composed = await composeMercadoLibreWhiteStudio(
      cutoutBuffer,
      params.aspectRatio
    );
    const imageDataUrl = `data:${composed.mimeType};base64,${composed.buffer.toString("base64")}`;

    return {
      imageDataUrl,
      remoteImageUrl: cutoutUrl,
      cutoutUrl,
      width: composed.width,
      height: composed.height,
      pipeline: `${bgRemoveModel}+ml-white-studio`,
    };
  }

  // Paso 2B: Escenarios realistas con fal.ai (bria/product-shot, iclight-v2 o flux i2i)
  const scenePayload = buildSceneModelPayload({
    sceneModel,
    cutoutUrl,
    styleId: params.styleId,
    aspectRatio: params.aspectRatio,
  });

  const sceneResponse = await callFalRun(sceneModel, scenePayload);
  const sceneUrl = extractFalImageUrl(sceneResponse);
  if (!sceneUrl) {
    throw new Error("El modelo de escena IA no devolvió una imagen válida.");
  }

  // Estandarizamos resolución exacta (1200×1200 o 1080×1920) para descarga nítida y rápida
  const rawSceneBuf = await fetchImageBuffer(sceneUrl);
  const finalizedBuf = await sharp(rawSceneBuf)
    .resize(ratio.width, ratio.height, {
      fit: "cover",
      position: "centre",
    })
    .jpeg({ quality: 93, mozjpeg: true })
    .toBuffer();

  return {
    imageDataUrl: `data:image/jpeg;base64,${finalizedBuf.toString("base64")}`,
    remoteImageUrl: sceneUrl,
    cutoutUrl,
    width: ratio.width,
    height: ratio.height,
    pipeline: `${bgRemoveModel}+${sceneModel}`,
  };
}
