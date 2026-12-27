import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  buildSceneModelPayload,
  composeMercadoLibreWhiteStudio,
  extractFalImageUrl,
  validateInputImageDataUrl,
} from "../fal-studio";
import { DEMO_SAMPLE_PHOTOS, STUDIO_STYLES } from "../studio-styles";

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

  it("builds valid payloads for bria/product-shot, iclight-v2, and flux/dev/image-to-image", () => {
    const bria = buildSceneModelPayload({
      sceneModel: "fal-ai/bria/product-shot",
      cutoutUrl: "https://fal.media/item.png",
      styleId: "estudio_minimalista",
      aspectRatio: "1:1",
    });
    expect(bria.placement_type).toBe("manual_placement");
    expect(bria.shot_size).toEqual([1000, 1000]);
    expect(typeof bria.scene_description).toBe("string");

    const iclight = buildSceneModelPayload({
      sceneModel: "fal-ai/iclight-v2",
      cutoutUrl: "https://fal.media/item.png",
      styleId: "gastronomia",
      aspectRatio: "9:16",
    });
    expect(iclight.image_size).toBe("portrait_16_9");
    expect(typeof iclight.prompt).toBe("string");

    const flux = buildSceneModelPayload({
      sceneModel: "fal-ai/flux/dev/image-to-image",
      cutoutUrl: "https://fal.media/item.png",
      styleId: "lifestyle_urbano",
      aspectRatio: "1:1",
    });
    expect(flux.image_size).toBe("square_hd");
    expect(flux.num_images).toBe(1);
  });

  it("composes exact 1200x1200 and 1080x1920 pure #FFFFFF Mercado Libre shots", async () => {
    // Generamos un producto sintético con canal transparente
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

    const square = await composeMercadoLibreWhiteStudio(syntheticCutout, "1:1");
    expect(square.width).toBe(1200);
    expect(square.height).toBe(1200);

    const squareMeta = await sharp(square.buffer).metadata();
    expect(squareMeta.width).toBe(1200);
    expect(squareMeta.height).toBe(1200);

    // Verificamos que la esquina superior izquierda sea blanco puro #FFFFFF (255, 255, 255)
    const { data: topLeftPixel } = await sharp(square.buffer)
      .extract({ left: 0, top: 0, width: 1, height: 1 })
      .raw()
      .toBuffer({ resolveWithObject: true });

    expect(topLeftPixel[0]).toBe(255);
    expect(topLeftPixel[1]).toBe(255);
    expect(topLeftPixel[2]).toBe(255);

    const vertical = await composeMercadoLibreWhiteStudio(syntheticCutout, "9:16");
    expect(vertical.width).toBe(1080);
    expect(vertical.height).toBe(1920);
  });

  it("includes optimized real example assets for all 4 styles and 3 demo photos", () => {
    expect(STUDIO_STYLES).toHaveLength(4);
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
