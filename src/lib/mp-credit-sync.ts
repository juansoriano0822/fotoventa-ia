import crypto from "crypto";
import { MercadoPagoConfig, Payment } from "mercadopago";
import { PACK_MAP, PackId } from "./pricing";
import { getSupabaseAdminClient } from "./supabase";

/**
 * Verifica la firma criptográfica x-signature de Mercado Pago cuando MERCADOPAGO_WEBHOOK_SECRET está configurado.
 */
export function verifyMercadoPagoSignature(params: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string | undefined;
}): boolean {
  const { xSignature, xRequestId, dataId, secret } = params;
  if (!secret) return true;
  if (!xSignature || !dataId) return false;

  const parts = xSignature.split(",");
  let ts = "";
  let v1 = "";
  for (const part of parts) {
    const [k, val] = part.trim().split("=");
    if (k === "ts") ts = val || "";
    if (k === "v1") v1 = val || "";
  }
  if (!ts || !v1) return false;

  const manifest = `id:${dataId};request-id:${xRequestId || ""};ts:${ts};`;
  const computed = crypto
    .createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(v1));
  } catch {
    return false;
  }
}

export interface SyncPaymentResult {
  approved: boolean;
  status: string;
  packId?: PackId;
  userId?: string;
  email?: string;
  creditsAdded?: number;
  aiCredits?: number;
  flyersUnlimited?: boolean;
}

/**
 * Consulta el pago directamente en la API oficial de Mercado Pago y acredita en fv_users / fv_payments
 * de forma 100% idempotente (nunca duplica créditos aunque coincidan el webhook y el retorno del navegador).
 */
export async function syncApprovedMercadoPagoPayment(
  paymentId: string
): Promise<SyncPaymentResult> {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) {
    return { approved: false, status: "unconfigured" };
  }

  const client = new MercadoPagoConfig({ accessToken });
  const paymentApi = new Payment(client);
  const payment = await paymentApi.get({ id: String(paymentId) });

  const status = String(payment.status || "unknown");
  if (status !== "approved" || !payment.external_reference) {
    return { approved: false, status };
  }

  const [userId, packIdRaw] = payment.external_reference.split("::");
  const pack = PACK_MAP[packIdRaw as PackId];
  if (!userId || !pack) {
    return { approved: true, status };
  }

  const meta = (payment.metadata || {}) as Record<string, unknown>;
  const buyerEmailRaw =
    (typeof meta.buyer_email === "string" && meta.buyer_email) ||
    payment.payer?.email ||
    "";
  const buyerEmail = buyerEmailRaw.trim().toLowerCase() || undefined;

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return {
      approved: true,
      status,
      packId: pack.id,
      userId,
      email: buyerEmail,
      creditsAdded: pack.credits,
      flyersUnlimited: pack.flyersUnlimited,
    };
  }

  // Idempotencia: verificamos que mp_payment_id no haya sido acreditado antes
  const { data: existing } = await supabaseAdmin
    .from("fv_payments")
    .select("mp_payment_id")
    .eq("mp_payment_id", String(payment.id))
    .maybeSingle();

  if (!existing) {
    await supabaseAdmin.from("fv_users").upsert(
      {
        id: userId,
        email: buyerEmail,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    const { error: insertErr } = await supabaseAdmin.from("fv_payments").insert({
      mp_payment_id: String(payment.id),
      user_id: userId,
      pack_id: pack.id,
      amount_ars: payment.transaction_amount ?? pack.priceArs,
      credits_added: pack.credits,
      status,
      payment_method: payment.payment_method_id ?? "mercadopago",
    });

    // Solo acreditamos si fuimos quienes insertaron el pago (previene race conditions)
    if (!insertErr) {
      const { error: rpcErr } = await supabaseAdmin.rpc(
        "fv_increment_ai_credits",
        {
          p_user_id: userId,
          p_delta: pack.credits,
          p_unlock_flyers: pack.flyersUnlimited,
        }
      );

      // Fallback defensivo si no existiera el RPC todavía
      if (rpcErr) {
        const { data: currentRow } = await supabaseAdmin
          .from("fv_users")
          .select("ai_credits")
          .eq("id", userId)
          .maybeSingle();

        await supabaseAdmin
          .from("fv_users")
          .update({
            ai_credits: (currentRow?.ai_credits ?? 0) + pack.credits,
            flyers_unlimited: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId);
      }
    }
  }

  const { data: updatedUser } = await supabaseAdmin
    .from("fv_users")
    .select("email, ai_credits, flyers_unlimited")
    .eq("id", userId)
    .maybeSingle();

  return {
    approved: true,
    status,
    packId: pack.id,
    userId,
    email: updatedUser?.email || buyerEmail,
    creditsAdded: pack.credits,
    aiCredits: updatedUser?.ai_credits ?? undefined,
    flyersUnlimited: updatedUser?.flyers_unlimited ?? true,
  };
}
