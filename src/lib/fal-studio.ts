import { fal } from "@fal-ai/client";
import sharp from "sharp";
import {
  ASPECT_RATIO_MAP,
  AspectRatioId,
  STUDIO_STYLE_MAP,
  StudioStyleId,
} from "./studio-styles";

const MAX_IMAGE_DATA_URL_LENGTH = 10_500_000; // ~7.5MB en base64

export const DEFAULT_KONTEXT_MODEL = "fal-ai/flux-pro/kontext";
export const DEFAULT_BG_REMOVE_MODEL = "fal-ai/birefnet/v2";
export const DEFAULT_FALLBACK_SCENE_MODEL = "fal-ai/bria/product-shot";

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

async function runFalModel(
  modelId: string,
  input: Record<string, unknown>
): Promise<Record<string, unknown>> {
  fal.config({ credentials: getFalKey() });
  const response = await fal.subscribe(modelId, {
    input,
    logs: false,
  });
  return ((response as { data?: unknown })?.data ?? response) as Record<
    string,
    unknown
  >;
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
 * Construye el payload para fal-ai/flux-pro/kontext respetando el estilo y aspect_ratio ("1:1" o "9:16").
 */
export function buildKontextPayload(params: {
  imageUrl: string;
  styleId: StudioStyleId;
  aspectRatio: AspectRatioId;
}): Record<string, unknown> {
  const style = STUDIO_STYLE_MAP[params.styleId];
  return {
    prompt: style.kontextPrompt,
    image_url: params.imageUrl,
    aspect_ratio: params.aspectRatio,
    output_format: params.styleId === "sin-fondo" ? "png" : "jpeg",
  };
}

/**
 * Construye el payload de respaldo para modelos de escena como fal-ai/bria/product-shot,
 * fal-ai/iclight-v2 o fal-ai/flux/dev/image-to-image.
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

/**
 * Post-procesa la salida de Mercado Libre generada por Kontext a 1200×1200 (o 1080×1920)
 * garantizando que los bordes exteriores sean 100% blanco puro #FFFFFF (RGB 255,255,255)
 * sin lavar los colores ni la sombra de contacto debajo del producto.
 */
export async function finalizeMercadoLibrePureWhite(
  sourceBuffer: Buffer,
  aspectRatio: AspectRatioId
): Promise<{ buffer: Buffer; mimeType: "image/jpeg"; width: number; height: number }> {
  const { width, height } = ASPECT_RATIO_MAP[aspectRatio];

  const resized = await sharp(sourceBuffer)
    .resize(width, height, {
      fit: "contain",
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .png()
    .toBuffer();

  // Máscara suave de borde blanco puro #FFFFFF en el perímetro exterior (sin tocar el centro)
  const borderSvg = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="4%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="10%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="botFade" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="4%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="10%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="leftFade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="4%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="10%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="rightFade" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="4%" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="10%" stop-color="#ffffff" stop-opacity="0" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#topFade)" />
      <rect width="${width}" height="${height}" fill="url(#botFade)" />
      <rect width="${width}" height="${height}" fill="url(#leftFade)" />
      <rect width="${width}" height="${height}" fill="url(#rightFade)" />
    </svg>`
  );

  const finalBuf = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite([
      { input: resized, top: 0, left: 0 },
      { input: borderSvg, top: 0, left: 0 },
    ])
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .jpeg({ quality: 94, mozjpeg: true })
    .toBuffer();

  return { buffer: finalBuf, mimeType: "image/jpeg", width, height };
}

/**
 * Compone un recorte PNG transparente (fallback de Mercado Libre) sobre fondo blanco puro #FFFFFF
 * con sombra de contacto suave.
 */
export async function composeMercadoLibreWhiteStudio(
  cutoutBuffer: Buffer,
  aspectRatio: AspectRatioId
): Promise<{ buffer: Buffer; mimeType: "image/jpeg"; width: number; height: number }> {
  const { width, height } = ASPECT_RATIO_MAP[aspectRatio];

  let trimmedBuf: Buffer;
  try {
    trimmedBuf = await sharp(cutoutBuffer).ensureAlpha().trim().png().toBuffer();
  } catch {
    trimmedBuf = await sharp(cutoutBuffer).ensureAlpha().png().toBuffer();
  }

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
  const prodTop = Math.round((height - prodH) / 2 - height * 0.015);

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
      </defs>
      <ellipse cx="${shadowCx}" cy="${shadowCy}" rx="${shadowRx}" ry="${shadowRy}" fill="url(#contactShadow)" />
    </svg>`
  );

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
 * Centra un recorte transparente en un lienzo RGBA transparente real (.PNG)
 * de dimensiones exactas (1200×1200 o 1080×1920) listo para Canva, historias y flyers.
 */
export async function composeTransparentPngCutout(
  cutoutBuffer: Buffer,
  aspectRatio: AspectRatioId
): Promise<{ buffer: Buffer; mimeType: "image/png"; width: number; height: number }> {
  const { width, height } = ASPECT_RATIO_MAP[aspectRatio];

  let trimmedBuf: Buffer;
  try {
    trimmedBuf = await sharp(cutoutBuffer).ensureAlpha().trim().png().toBuffer();
  } catch {
    trimmedBuf = await sharp(cutoutBuffer).ensureAlpha().png().toBuffer();
  }

  const maxW = Math.round(width * 0.86);
  const maxH = Math.round(height * (aspectRatio === "1:1" ? 0.86 : 0.76));

  const resized = await sharp(trimmedBuf)
    .resize(maxW, maxH, {
      fit: "inside",
      withoutEnlargement: false,
    })
    .png()
    .toBuffer({ resolveWithObject: true });

  const left = Math.max(0, Math.round((width - resized.info.width) / 2));
  const top = Math.max(0, Math.round((height - resized.info.height) / 2));

  const finalBuf = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resized.data, left, top }])
    .png({ compressionLevel: 8 })
    .toBuffer();

  return { buffer: finalBuf, mimeType: "image/png", width, height };
}

export interface ProductPhotoGenerationResult {
  imageDataUrl: string;
  remoteImageUrl: string;
  width: number;
  height: number;
  mimeType: "image/jpeg" | "image/png";
  isTransparent: boolean;
  pipeline: string;
}

/**
 * Pipeline profesional de FotoVenta IA sobre @fal-ai/client:
 * - Primario: `fal-ai/flux-pro/kontext` para aislar únicamente el producto principal,
 *   eliminar muebles/sillas/desorden e integrarlo de forma fotorrealista con sombras reales.
 * - Para `sin-fondo`: Kontext (aislamiento sobre #FFFFFF puro) -> `fal-ai/birefnet/v2` (`output_format: "png"`)
 *   -> PNG transparente real con canal alfa.
 * - Para `mercado_libre`: Kontext -> post-proceso `sharp` a 1200×1200 (o 1080×1920) con bordes #FFFFFF puros.
 * - Fallback automático a `fal-ai/birefnet/v2` + `fal-ai/bria/product-shot` si Kontext fallara.
 */
export async function generateProductPhotoWithFal(params: {
  imageDataUrl: string;
  styleId: StudioStyleId;
  aspectRatio: AspectRatioId;
}): Promise<ProductPhotoGenerationResult> {
  const kontextModel =
    process.env.FAL_KONTEXT_MODEL?.trim() || DEFAULT_KONTEXT_MODEL;
  const bgRemoveModel =
    process.env.FAL_BG_REMOVE_MODEL?.trim() || DEFAULT_BG_REMOVE_MODEL;
  const fallbackSceneModel =
    process.env.FAL_SCENE_MODEL?.trim() || DEFAULT_FALLBACK_SCENE_MODEL;

  const ratio = ASPECT_RATIO_MAP[params.aspectRatio];

  // ===========================================================================
  // ESTILO 5: SIN FONDO (PNG TRANSPARENTE REAL)
  // ===========================================================================
  if (params.styleId === "sin-fondo") {
    let sourceForBiref = params.imageDataUrl;
    let usedKontext = false;

    try {
      const kontextData = await runFalModel(
        kontextModel,
        buildKontextPayload({
          imageUrl: params.imageDataUrl,
          styleId: "sin-fondo",
          aspectRatio: params.aspectRatio,
        })
      );
      const isolatedUrl = extractFalImageUrl(kontextData);
      if (isolatedUrl) {
        sourceForBiref = isolatedUrl;
        usedKontext = true;
      }
    } catch (err) {
      console.warn(
        "[FotoVenta Kontext sin-fondo fallback -> birefnet directo]",
        err instanceof Error ? err.message : err
      );
    }

    const birefData = await runFalModel(bgRemoveModel, {
      image_url: sourceForBiref,
      model: "General Use (Heavy)",
      output_format: "png",
    });

    const transparentUrl = extractFalImageUrl(birefData);
    if (!transparentUrl) {
      throw new Error(
        "No pudimos generar el recorte transparente PNG. Probá con otra foto."
      );
    }

    const rawCutoutBuf = await fetchImageBuffer(transparentUrl);
    const composed = await composeTransparentPngCutout(
      rawCutoutBuf,
      params.aspectRatio
    );

    return {
      imageDataUrl: `data:image/png;base64,${composed.buffer.toString("base64")}`,
      remoteImageUrl: transparentUrl,
      width: composed.width,
      height: composed.height,
      mimeType: "image/png",
      isTransparent: true,
      pipeline: usedKontext
        ? `${kontextModel}+${bgRemoveModel}:png`
        : `${bgRemoveModel}:png`,
    };
  }

  // ===========================================================================
  // ESTILOS CON ESCENA O FONDO BLANCO MERCADO LIBRE (Primario: flux-pro/kontext)
  // ===========================================================================
  try {
    const kontextData = await runFalModel(
      kontextModel,
      buildKontextPayload({
        imageUrl: params.imageDataUrl,
        styleId: params.styleId,
        aspectRatio: params.aspectRatio,
      })
    );
    const kontextUrl = extractFalImageUrl(kontextData);
    if (!kontextUrl) {
      throw new Error("fal-ai/flux-pro/kontext no devolvió una imagen válida.");
    }

    const rawBuf = await fetchImageBuffer(kontextUrl);

    if (params.styleId === "mercado_libre") {
      const finalized = await finalizeMercadoLibrePureWhite(
        rawBuf,
        params.aspectRatio
      );
      return {
        imageDataUrl: `data:image/jpeg;base64,${finalized.buffer.toString("base64")}`,
        remoteImageUrl: kontextUrl,
        width: finalized.width,
        height: finalized.height,
        mimeType: "image/jpeg",
        isTransparent: false,
        pipeline: `${kontextModel}+ml-pure-white`,
      };
    }

    const finalizedBuf = await sharp(rawBuf)
      .resize(ratio.width, ratio.height, {
        fit: "cover",
        position: "centre",
      })
      .jpeg({ quality: 93, mozjpeg: true })
      .toBuffer();

    return {
      imageDataUrl: `data:image/jpeg;base64,${finalizedBuf.toString("base64")}`,
      remoteImageUrl: kontextUrl,
      width: ratio.width,
      height: ratio.height,
      mimeType: "image/jpeg",
      isTransparent: false,
      pipeline: kontextModel,
    };
  } catch (kontextErr) {
    console.warn(
      "[FotoVenta Kontext fallback -> birefnet + bria/product-shot]",
      kontextErr instanceof Error ? kontextErr.message : kontextErr
    );

    // Fallback resiliente: BiRefNet v2 + compositor ML o Bria Product Shot
    const birefData = await runFalModel(bgRemoveModel, {
      image_url: params.imageDataUrl,
      model: "General Use (Heavy)",
      output_format: "png",
    });
    const cutoutUrl = extractFalImageUrl(birefData);
    if (!cutoutUrl) {
      throw kontextErr;
    }

    if (params.styleId === "mercado_libre") {
      const cutoutBuf = await fetchImageBuffer(cutoutUrl);
      const composed = await composeMercadoLibreWhiteStudio(
        cutoutBuf,
        params.aspectRatio
      );
      return {
        imageDataUrl: `data:image/jpeg;base64,${composed.buffer.toString("base64")}`,
        remoteImageUrl: cutoutUrl,
        width: composed.width,
        height: composed.height,
        mimeType: "image/jpeg",
        isTransparent: false,
        pipeline: `${bgRemoveModel}+ml-white-studio-fallback`,
      };
    }

    const sceneData = await runFalModel(
      fallbackSceneModel,
      buildSceneModelPayload({
        sceneModel: fallbackSceneModel,
        cutoutUrl,
        styleId: params.styleId,
        aspectRatio: params.aspectRatio,
      })
    );
    const sceneUrl = extractFalImageUrl(sceneData);
    if (!sceneUrl) {
      throw kontextErr;
    }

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
      width: ratio.width,
      height: ratio.height,
      mimeType: "image/jpeg",
      isTransparent: false,
      pipeline: `${bgRemoveModel}+${fallbackSceneModel}-fallback`,
    };
  }
}
