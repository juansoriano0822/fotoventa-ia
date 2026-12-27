import { NextRequest, NextResponse } from "next/server";
import {
  syncApprovedMercadoPagoPayment,
  verifyMercadoPagoSignature,
} from "@/lib/mp-credit-sync";

/**
 * Webhook oficial de Mercado Pago para FotoVenta IA:
 * Verifica la firma x-signature (si MERCADOPAGO_WEBHOOK_SECRET está configurado),
 * consulta el pago directo en la API oficial y acredita créditos + Flyers ilimitados sin duplicar.
 */
export async function POST(req: NextRequest) {
  try {
    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
      return NextResponse.json({ received: true, mode: "unconfigured" });
    }

    const url = new URL(req.url);
    const body = await req.json().catch(() => ({}));
    const topic =
      body?.type ||
      body?.topic ||
      url.searchParams.get("topic") ||
      url.searchParams.get("type");
    const paymentId =
      body?.data?.id ||
      url.searchParams.get("data.id") ||
      url.searchParams.get("id");

    if (topic !== "payment" || !paymentId) {
      return NextResponse.json({ received: true, ignored: true });
    }

    const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
    if (secret && req.headers.get("x-signature")) {
      const valid = verifyMercadoPagoSignature({
        xSignature: req.headers.get("x-signature"),
        xRequestId: req.headers.get("x-request-id"),
        dataId: String(paymentId),
        secret,
      });

      if (!valid) {
        console.warn("[FotoVenta MP Webhook] Firma x-signature inválida");
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    }

    const result = await syncApprovedMercadoPagoPayment(String(paymentId));
    return NextResponse.json({ received: true, status: result.status });
  } catch (err) {
    console.error("[FotoVenta MP Webhook Error]", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
