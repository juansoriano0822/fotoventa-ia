import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  CREDIT_PACKS,
  formatArs,
  FREE_FLYER_DOWNLOADS_LIMIT,
  getPricePerPhotoArs,
  PACK_MAP,
} from "../pricing";
import { verifyMercadoPagoSignature } from "../mp-credit-sync";

describe("pricing & Mercado Pago security", () => {
  it("defines the 3 ARS packs with correct credits, prices, and unlimited flyers", () => {
    expect(CREDIT_PACKS).toHaveLength(3);
    expect(FREE_FLYER_DOWNLOADS_LIMIT).toBe(3);

    expect(PACK_MAP.pack_prueba.credits).toBe(10);
    expect(PACK_MAP.pack_prueba.priceArs).toBe(2900);
    expect(PACK_MAP.pack_prueba.flyersUnlimited).toBe(true);

    expect(PACK_MAP.pack_emprendedor.credits).toBe(30);
    expect(PACK_MAP.pack_emprendedor.priceArs).toBe(6900);
    expect(PACK_MAP.pack_emprendedor.flyersUnlimited).toBe(true);

    expect(PACK_MAP.pack_comercio.credits).toBe(80);
    expect(PACK_MAP.pack_comercio.priceArs).toBe(14900);
    expect(PACK_MAP.pack_comercio.flyersUnlimited).toBe(true);
  });

  it("formats ARS prices and calculates price per photo", () => {
    expect(formatArs(2900)).toContain("2");
    expect(formatArs(2900).startsWith("$")).toBe(true);
    expect(getPricePerPhotoArs(PACK_MAP.pack_prueba)).toBe(290);
    expect(getPricePerPhotoArs(PACK_MAP.pack_emprendedor)).toBe(230);
    expect(getPricePerPhotoArs(PACK_MAP.pack_comercio)).toBe(186);
  });

  it("verifies Mercado Pago x-signature HMAC-SHA256 correctly", () => {
    const secret = "mp-test-secret-123";
    const dataId = "9988776655";
    const reqId = "req-abc-001";
    const ts = "1730000000";
    const manifest = `id:${dataId};request-id:${reqId};ts:${ts};`;
    const v1 = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

    expect(
      verifyMercadoPagoSignature({
        xSignature: `ts=${ts},v1=${v1}`,
        xRequestId: reqId,
        dataId,
        secret,
      })
    ).toBe(true);

    expect(
      verifyMercadoPagoSignature({
        xSignature: `ts=${ts},v1=${"0".repeat(64)}`,
        xRequestId: reqId,
        dataId,
        secret,
      })
    ).toBe(false);

    expect(
      verifyMercadoPagoSignature({
        xSignature: null,
        xRequestId: reqId,
        dataId,
        secret,
      })
    ).toBe(false);

    expect(
      verifyMercadoPagoSignature({
        xSignature: null,
        xRequestId: null,
        dataId: null,
        secret: undefined,
      })
    ).toBe(true);
  });
});
