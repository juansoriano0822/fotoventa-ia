import { describe, expect, it } from "vitest";
import {
  buildFlyerShareText,
  buildWhatsAppMeUrl,
  computeProductPhotoDrawRect,
  createSampleProductDataUrl,
  FLYER_TEMPLATES,
  formatFlyerPrice,
  getFlyerCanvasDimensions,
} from "../flyer-renderer";

describe("flyer-renderer helpers", () => {
  it("exposes all 4 required visual templates", () => {
    expect(FLYER_TEMPLATES.map((t) => t.id)).toEqual([
      "oferta_roja",
      "minimalista_premium",
      "gastronomica_oscura",
      "liquidacion_2x1",
    ]);
  });

  it("formats Argentine prices cleanly", () => {
    expect(formatFlyerPrice("")).toBe("");
    expect(formatFlyerPrice("24900")).toMatch(/^\$ 24[.,]900$/);
    expect(formatFlyerPrice("$ 14900")).toMatch(/^\$ 14[.,]900$/);
    expect(formatFlyerPrice("2x $5.000")).toBe("$ 2x $5.000");
  });

  it("computes exact 1:1 and 9:16 PNG canvas dimensions", () => {
    expect(getFlyerCanvasDimensions("1:1")).toEqual({ width: 1080, height: 1080 });
    expect(getFlyerCanvasDimensions("9:16")).toEqual({ width: 1080, height: 1920 });
  });

  it("fills the entire product frame with cover mode for vertical 9:16 photos without white gaps", () => {
    const box = { x: 96, y: 122, w: 888, h: 500 };

    // Foto vertical 9:16 (1080x1920) centrada
    const centered = computeProductPhotoDrawRect({
      imgWidth: 1080,
      imgHeight: 1920,
      box,
      imageFit: "cover",
      imageZoom: 1,
      imageOffsetX: 0,
      imageOffsetY: 0,
    });
    expect(centered.drawW).toBeGreaterThanOrEqual(box.w);
    expect(centered.drawH).toBeGreaterThanOrEqual(box.h);
    expect(centered.dx).toBeLessThanOrEqual(box.x);
    expect(centered.dx + centered.drawW).toBeGreaterThanOrEqual(box.x + box.w);
    expect(centered.dy).toBeLessThanOrEqual(box.y);
    expect(centered.dy + centered.drawH).toBeGreaterThanOrEqual(box.y + box.h);

    // Incluso al desplazar verticalmente al extremo (-100 o +100), nunca deja márgenes vacíos
    const topPanned = computeProductPhotoDrawRect({
      imgWidth: 1080,
      imgHeight: 1920,
      box,
      imageFit: "cover",
      imageZoom: 1,
      imageOffsetX: 100,
      imageOffsetY: 100,
    });
    expect(topPanned.dy).toBeLessThanOrEqual(box.y + 0.01);
    expect(topPanned.dy + topPanned.drawH).toBeGreaterThanOrEqual(box.y + box.h - 0.01);
    expect(topPanned.dx).toBeLessThanOrEqual(box.x + 0.01);
    expect(topPanned.dx + topPanned.drawW).toBeGreaterThanOrEqual(box.x + box.w - 0.01);

    // Si es un PNG transparente (sin-fondo), mantiene proporción limpia sin recortar ni deformar
    const transparentRect = computeProductPhotoDrawRect({
      imgWidth: 1200,
      imgHeight: 1200,
      box,
      isTransparentPng: true,
      imageZoom: 1,
      imageOffsetX: 0,
      imageOffsetY: 0,
    });
    expect(transparentRect.drawW).toBeCloseTo(transparentRect.drawH, 2);
    expect(transparentRect.drawH).toBeLessThanOrEqual(box.h);
  });

  it("normalizes Argentine WhatsApp numbers into clickable wa.me URLs", () => {
    expect(buildWhatsAppMeUrl("11 5555-4444")).toBe("https://wa.me/5491155554444");
    expect(buildWhatsAppMeUrl("011 15-5555-4444")).toBe("https://wa.me/5491155554444");
    expect(buildWhatsAppMeUrl("0351 15 612-3456")).toBe("https://wa.me/5493516123456");
    expect(buildWhatsAppMeUrl("+54 9 11 5555-4444")).toBe("https://wa.me/5491155554444");
    expect(buildWhatsAppMeUrl("54 11 5555-4444")).toBe("https://wa.me/5491155554444");
    expect(buildWhatsAppMeUrl("")).toBeNull();
  });

  it("builds a complete WhatsApp share caption with title, price, and clickable wa.me link", () => {
    const text = buildFlyerShareText({
      title: "Zapatillas Running Pro",
      subtitle: "Talles 36 al 44",
      price: "49900",
      oldPrice: "64900",
      promoTag: "Envío Gratis",
      whatsapp: "11 5555-4444",
      instagram: "tutienda.ar",
    });

    expect(text).toContain("*ENVÍO GRATIS*");
    expect(text).toContain("*Zapatillas Running Pro*");
    expect(text).toMatch(/49[.,]900/);
    expect(text).toContain("https://wa.me/5491155554444");
    expect(text).toContain("@tutienda.ar");
  });

  it("builds a valid sample SVG data URL", () => {
    const url = createSampleProductDataUrl();
    expect(url.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
  });
});
