import { NextRequest, NextResponse } from "next/server";
import { syncApprovedMercadoPagoPayment } from "@/lib/mp-credit-sync";

/**
 * Llamado al volver desde Mercado Pago (/pago/resultado?payment_id=...)
 * para acreditar el pack al instante en Supabase sin esperar demoras del webhook.
 */
export async function GET(req: NextRequest) {
  try {
    const paymentId = req.nextUrl.searchParams.get("payment_id");
    if (!paymentId) {
      return NextResponse.json({ error: "Falta payment_id" }, { status: 400 });
    }

    const result = await syncApprovedMercadoPagoPayment(paymentId);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[FotoVenta MP Verify Error]", err);
    return NextResponse.json(
      { error: "No pudimos verificar el pago en Mercado Pago." },
      { status: 500 }
    );
  }
}
