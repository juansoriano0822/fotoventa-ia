import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  buildKontextPayload,
  buildSceneModelPayload,
  composeMercadoLibreWhiteStudio,
  composeTransparentPngCutout,
  extractFalImageUrl,
  finalizeMercadoLibrePureWhite,
  validateInputImageDataUrl,
} from "../fal-studio";
import {
  DEMO_SAMPLE_PHOTOS,
  resolveStudioStyleId,
  STUDIO_STYLES,
} from "../studio-styles";

describe("fal-studio pipeline helpers", () => {
  it("validates image data URLs and rejects external URLs or invalid formats", () => {
    expect(
      validateInputImageDataUrl("data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/").valid
    ).toBe(true);
    expect(
      validateInputImageDataUrl("data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==").valid
    ).toBe(true);
    expect(validateInputImageDataUrl("https://evil.example/ssrf.png").valid).toBe(false);
    expect(validateInputImageDataUrl("data:image/svg+xml;base64,PHN2Zz4=").valid).toBe(
      false
    );
  });

  it("extracts image URLs from both single-image and images-array fal.ai responses", () => {
    expect(
      extractFalImageUrl({ image: { url: "https://fal.media/cutout.png" } })
    ).toBe("https://fal.media/cutout.png");
    expect(
      extractFalImageUrl({ images: [{ url: "https://fal.media/scene.jpg" }] })
    ).toBe("https://fal.media/scene.jpg");
    expect(extractFalImageUrl({})).toBeNull();
  });

  it("resolves canonical style IDs and short aliases including sin-fondo", () => {
    expect(resolveStudioStyleId("sin-fondo")).toBe("sin-fondo");
    expect(resolveStudioStyleId("sin_fondo")).toBe("sin-fondo");
    expect(resolveStudioStyleId("mercadolibre")).toBe("mercado_libre");
    expect(resolveStudioStyleId("mercado_libre")).toBe("mercado_libre");
    expect(resolveStudioStyleId("minimalista")).toBe("estudio_minimalista");
    expect(resolveStudioStyleId("gastronomia")).toBe("gastronomia");
    expect(resolveStudioStyleId("urbano")).toBe("lifestyle_urbano");
    expect(resolveStudioStyleId("inexistente")).toBeNull();
  });

  it("builds valid fal-ai/flux-pro/kontext payloads respecting aspect_ratio and output_format", () => {
    const ml = buildKontextPayload({
      imageUrl: "https://fal.media/raw.jpg",
      styleId: "mercado_libre",
      aspectRatio: "1:1",
    });
    expect(ml.aspect_ratio).toBe("1:1");
    expect(ml.output_format).toBe("jpeg");
    expect(String(ml.prompt)).toContain("#FFFFFF");

    const sinFondo = buildKontextPayload({
      imageUrl: "https://fal.media/raw.jpg",
      styleId: "sin-fondo",
      aspectRatio: "9:16",
    });
    expect(sinFondo.aspect_ratio).toBe("9:16");
    expect(sinFondo.output_format).toBe("png");
    expect(String(sinFondo.prompt)).toContain("completely remove all background furniture");

    const gastro = buildKontextPayload({
      imageUrl: "https://fal.media/raw.jpg",
      styleId: "gastronomia",
      aspectRatio: "9:16",
    });
    expect(gastro.aspect_ratio).toBe("9:16");
    expect(String(gastro.prompt)).toContain("rustic wooden restaurant table");
  });

  it("builds valid fallback payloads for bria/product-shot, iclight-v2, and flux/dev/image-to-image", () => {
    const bria = buildSceneModelPayload({
      sceneModel: "fal-ai/bria/product-shot",
      cutoutUrl: "https://fal.media/item.png",
      styleId: "estudio_minimalista",
      aspectRatio: "1:1",
    });
    expect(bria.placement_type).toBe("manual_placement");
    expect(bria.shot_size).toEqual([1000, 1000]);

    const iclight = buildSceneModelPayload({
      sceneModel: "fal-ai/iclight-v2",
      cutoutUrl: "https://fal.media/item.png",
      styleId: "gastronomia",
      aspectRatio: "9:16",
    });
    expect(iclight.image_size).toBe("portrait_16_9");

    const flux = buildSceneModelPayload({
      sceneModel: "fal-ai/flux/dev/image-to-image",
      cutoutUrl: "https://fal.media/item.png",
      styleId: "lifestyle_urbano",
      aspectRatio: "1:1",
    });
    expect(flux.image_size).toBe("square_hd");
  });

  it("finalizes Mercado Libre output to exact 1200x1200 with pure #FFFFFF exterior borders", async () => {
    // Simulamos una salida ligeramente grisácea en los bordes (#f4f4f4) con producto central
    const offWhiteSample = await sharp({
      create: {
        width: 1024,
        height: 1024,
        channels: 3,
        background: { r: 244, g: 244, b: 244 },
      },
    })
      .composite([
        {
          input: Buffer.from(
            `<svg width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
              <rect x="260" y="260" width="504" height="504" rx="40" fill="#ea580c" />
            </svg>`
          ),
          top: 0,
          left: 0,
        },
      ])
      .jpeg()
      .toBuffer();

    const finalized = await finalizeMercadoLibrePureWhite(offWhiteSample, "1:1");
    expect(finalized.width).toBe(1200);
    expect(finalized.height).toBe(1200);

    const { data: corner } = await sharp(finalized.buffer)
      .extract({ left: 0, top: 0, width: 1, height: 1 })
      .raw()
      .toBuffer({ resolveWithObject: true });

    expect(corner[0]).toBe(255);
    expect(corner[1]).toBe(255);
    expect(corner[2]).toBe(255);
  });

  it("composes real transparent RGBA PNG cutouts (sin-fondo) and fallback ML shots", async () => {
    const syntheticCutout = await sharp({
      create: {
        width: 300,
        height: 400,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([
        {
          input: Buffer.from(
            `<svg width="300" height="400" xmlns="http://www.w3.org/2000/svg">
              <rect x="60" y="50" width="180" height="280" rx="24" fill="#ea580c" />
            </svg>`
          ),
          top: 0,
          left: 0,
        },
      ])
      .png()
      .toBuffer();

    // PNG transparente real (sin-fondo)
    const pngCutout = await composeTransparentPngCutout(syntheticCutout, "1:1");
    expect(pngCutout.mimeType).toBe("image/png");
    expect(pngCutout.width).toBe(1200);
    expect(pngCutout.height).toBe(1200);

    const pngMeta = await sharp(pngCutout.buffer).metadata();
    expect(pngMeta.hasAlpha).toBe(true);
    expect(pngMeta.format).toBe("png");

    // Verificamos canal alfa 0 (transparente real) en la esquina (0,0)
    const { data: cornerRgba } = await sharp(pngCutout.buffer)
      .ensureAlpha()
      .extract({ left: 0, top: 0, width: 1, height: 1 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(cornerRgba[3]).toBe(0);

    // Fallback ML white studio
    const square = await composeMercadoLibreWhiteStudio(syntheticCutout, "1:1");
    expect(square.width).toBe(1200);
    expect(square.height).toBe(1200);

    const vertical = await composeMercadoLibreWhiteStudio(syntheticCutout, "9:16");
    expect(vertical.width).toBe(1080);
    expect(vertical.height).toBe(1920);
  });

  it("includes optimized real example assets for all 5 styles and 3 demo photos", () => {
    expect(STUDIO_STYLES).toHaveLength(5);
    expect(STUDIO_STYLES.some((s) => s.id === "sin-fondo")).toBe(true);

    for (const style of STUDIO_STYLES) {
      expect(style.previewImage.startsWith("/examples/")).toBe(true);
      const diskPath = path.join(process.cwd(), "public", style.previewImage);
      expect(fs.existsSync(diskPath)).toBe(true);
      expect(fs.statSync(diskPath).size).toBeGreaterThan(5_000);
    }

    expect(DEMO_SAMPLE_PHOTOS.map((d) => d.id)).toEqual([
      "zapatilla",
      "mate",
      "hamburguesa",
    ]);
    for (const sample of DEMO_SAMPLE_PHOTOS) {
      const diskPath = path.join(process.cwd(), "public", sample.imageUrl);
      expect(fs.existsSync(diskPath)).toBe(true);
      expect(fs.statSync(diskPath).size).toBeGreaterThan(5_000);
    }
  });
});
