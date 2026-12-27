import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";
import {
  checkFreeTrialEligibility,
  createSignedOtpToken,
  extractClientIp,
  isOtpEmailEnabled,
  validateAndNormalizeTrialEmail,
} from "@/lib/trial-guard";

/**
 * Envía un código OTP de 6 dígitos si RESEND_API_KEY está configurado.
 * Si RESEND_API_KEY no está cargado, responde otpRequired: false para no frenar el flujo.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawEmail = typeof body.email === "string" ? body.email : "";
    const fingerprint = typeof body.fingerprint === "string" ? body.fingerprint : "";
    const userId = typeof body.userId === "string" ? body.userId : "";

    const emailCheck = validateAndNormalizeTrialEmail(rawEmail);
    if (!emailCheck.valid || !emailCheck.canonicalEmail || !emailCheck.rawEmail) {
      return NextResponse.json(
        { error: emailCheck.error || "Email inválido." },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdminClient();
    if (supabaseAdmin) {
      const eligibility = await checkFreeTrialEligibility(supabaseAdmin, {
        canonicalEmail: emailCheck.canonicalEmail,
        clientIp: extractClientIp(req),
        fingerprint,
        userId,
      });

      if (!eligibility.allowed) {
        return NextResponse.json(
          {
            error: eligibility.reason,
            code: eligibility.code,
            budget: eligibility.budget,
          },
          { status: 429 }
        );
      }
    }

    if (!isOtpEmailEnabled()) {
      return NextResponse.json({ otpRequired: false, sent: false });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const { token, expiresAt } = createSignedOtpToken(emailCheck.canonicalEmail, code);

    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "FotoVenta IA <onboarding@resend.dev>";

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [emailCheck.rawEmail],
        subject: `Tu código de prueba gratis en FotoVenta IA: ${code}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:460px;margin:0 auto;padding:24px;color:#0f172a">
            <h2 style="margin:0 0 12px;color:#ea580c">FotoVenta IA</h2>
            <p style="margin:0 0 16px">Usá este código de 6 dígitos para activar tu foto de producto profesional gratuita con descarga incluida:</p>
            <div style="font-size:32px;font-weight:800;letter-spacing:6px;background:#fff7ed;border:2px solid #fdba74;border-radius:12px;padding:16px;text-align:center;color:#9a3412">${code}</div>
            <p style="margin:16px 0 0;font-size:13px;color:#64748b">Vence en 10 minutos. Si no pediste esta prueba, podés ignorar este correo.</p>
          </div>
        `,
      }),
    });

    if (!resendRes.ok) {
      const txt = await resendRes.text().catch(() => "");
      console.error("[FotoVenta Resend Error]", resendRes.status, txt);
      return NextResponse.json(
        { error: "No pudimos enviar el código de verificación. Intentá nuevamente." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      otpRequired: true,
      sent: true,
      otpToken: token,
      expiresAt,
    });
  } catch (err) {
    console.error("[FotoVenta Trial OTP Error]", err);
    return NextResponse.json(
      { error: "No pudimos procesar la verificación del correo." },
      { status: 500 }
    );
  }
}
