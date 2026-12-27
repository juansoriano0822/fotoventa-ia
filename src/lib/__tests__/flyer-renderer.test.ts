import { describe, expect, it } from "vitest";
import {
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

  it("builds a valid sample SVG data URL", () => {
    const url = createSampleProductDataUrl();
    expect(url.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
  });
});
