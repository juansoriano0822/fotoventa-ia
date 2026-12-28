import { NextRequest, NextResponse } from "next/server";
import {
  generateProductPhotoWithFal,
  validateInputImageDataUrl,
} from "@/lib/fal-studio";
import {
  ASPECT_RATIO_MAP,
  AspectRatioId,
  resolveStudioStyleId,
} from "@/lib/studio-styles";
import { getSupabaseAdminClient } from "@/lib/supabase";
import {
  checkFreeTrialEligibility,
  extractClientIp,
  getTrialBlockMessage,
  isOtpEmailEnabled,
  releaseFreeTrialSlot,
  reserveFreeTrialSlot,
  TrialKeys,
  validateAndNormalizeTrialEmail,
  verifySignedOtpToken,
} from "@/lib/trial-guard";

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  let reservedTrialKeys: TrialKeys | null = null;
  let consumedPaidCreditUserId: string | null = null;
  const supabaseAdmin = getSupabaseAdminClient();

  try {
    const body = await req.json().catch(() => ({}));
    const imageDataUrl =
      typeof body.imageDataUrl === "string" ? body.imageDataUrl : "";
    const styleId = resolveStudioStyleId(body.style);
    const aspectRatio = (body.aspectRatio || "1:1") as AspectRatioId;
    const mode = body.mode === "trial" ? "trial" : "paid";
    const userId =
      typeof body.userId === "string" && body.userId.trim()
        ? body.userId.trim().slice(0, 100)
        : `fv_usr_${Date.now()}`;

    if (!styleId) {
      return NextResponse.json(
        { error: "Estilo fotográfico no válido." },
        { status: 400 }
      );
    }

    if (!ASPECT_RATIO_MAP[aspectRatio]) {
      return NextResponse.json(
        { error: "Formato de imagen no válido (usá 1:1 o 9:16)." },
        { status: 400 }
      );
    }

    const imageCheck = validateInputImageDataUrl(imageDataUrl);
    if (!imageCheck.valid) {
      return NextResponse.json(
        { error: imageCheck.error || "Imagen inválida." },
        { status: 400 }
      );
    }

    if (!process.env.FAL_KEY) {
      return NextResponse.json(
        {
          error:
            "El estudio IA todavía no tiene configurada la clave FAL_KEY en el servidor.",
        },
        { status: 503 }
      );
    }

    let resolvedUserId = userId;
    let resolvedEmail: string | undefined;
    let remainingCredits: number | undefined;

    // =========================================================================
    // MODO PRUEBA GRATUITA BLINDADA (1 foto IA con descarga directa incluida)
    // =========================================================================
    if (mode === "trial") {
      const rawEmail = typeof body.email === "string" ? body.email : "";
      const fingerprint =
        typeof body.fingerprint === "string" ? body.fingerprint : "";
      const otpCode = typeof body.otpCode === "string" ? body.otpCode : "";
      const otpToken = typeof body.otpToken === "string" ? body.otpToken : "";

      const emailCheck = validateAndNormalizeTrialEmail(rawEmail);
      if (!emailCheck.valid || !emailCheck.canonicalEmail || !emailCheck.rawEmail) {
        return NextResponse.json(
          { error: emailCheck.error || "Ingresá un correo válido." },
          { status: 400 }
        );
      }

      if (isOtpEmailEnabled()) {
        const otpOk = verifySignedOtpToken(
          emailCheck.canonicalEmail,
          otpCode,
          otpToken
        );
        if (!otpOk) {
          return NextResponse.json(
            { error: "El código de 6 dígitos es inválido o venció. Pedí uno nuevo." },
            { status: 400 }
          );
        }
      }

      if (!supabaseAdmin) {
        return NextResponse.json(
          {
            error:
              "La prueba gratuita requiere Supabase configurado para el escudo anti-abuso.",
          },
          { status: 503 }
        );
      }

      resolvedEmail = emailCheck.rawEmail;
      const clientIp = extractClientIp(req);

      // Si el email ya tiene cuenta real previa en fv_users, consolidamos el userId
      const { data: existingUser } = await supabaseAdmin
        .from("fv_users")
        .select("id, ai_credits")
        .not("id", "like", "fv_trial:%")
        .ilike("email", emailCheck.rawEmail)
        .order("ai_credits", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingUser?.id) {
        resolvedUserId = existingUser.id;
      }

      const eligibility = await checkFreeTrialEligibility(supabaseAdmin, {
        canonicalEmail: emailCheck.canonicalEmail,
        clientIp,
        fingerprint,
        userId: resolvedUserId,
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

      // Reserva atómica antes de llamar a fal.ai (bloquea ataques en paralelo)
      const reservation = await reserveFreeTrialSlot(
        supabaseAdmin,
        eligibility.keys,
        eligibility.budget.limit,
        eligibility.budget.usedToday
      );

      if (!reservation.ok) {
        const blockCode = reservation.code || "DAILY_LIMIT";
        return NextResponse.json(
          {
            error: getTrialBlockMessage(blockCode, eligibility.budget.limit),
            code: blockCode,
          },
          { status: 429 }
        );
      }

      reservedTrialKeys = eligibility.keys;

      // Creamos o actualizamos la fila real del usuario con su email
      await supabaseAdmin.from("fv_users").upsert(
        {
          id: resolvedUserId,
          email: resolvedEmail,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );
    } else {
      // =======================================================================
      // MODO CRÉDITO PAGO (descuenta 1 crédito atómicamente en Supabase)
      // =======================================================================
      if (!supabaseAdmin) {
        return NextResponse.json(
          {
            error:
              "Supabase no está configurado en el servidor para verificar tus créditos.",
          },
          { status: 503 }
        );
      }

      let consumed = false;
      const { data: rpcConsumed, error: rpcErr } = await supabaseAdmin.rpc(
        "fv_consume_ai_credit",
        { p_user_id: resolvedUserId }
      );

      if (!rpcErr && typeof rpcConsumed === "boolean") {
        consumed = rpcConsumed;
      } else {
        // Fallback defensivo si no se ejecutó el RPC
        const { data: u } = await supabaseAdmin
          .from("fv_users")
          .select("ai_credits")
          .eq("id", resolvedUserId)
          .maybeSingle();

        if ((u?.ai_credits ?? 0) >= 1) {
          const { error: updErr } = await supabaseAdmin
            .from("fv_users")
            .update({
              ai_credits: (u?.ai_credits ?? 1) - 1,
              updated_at: new Date().toISOString(),
            })
            .eq("id", resolvedUserId)
            .gte("ai_credits", 1);
          consumed = !updErr;
        }
      }

      if (!consumed) {
        return NextResponse.json(
          {
            error:
              "No tenés créditos IA disponibles. Cargá un pack en Mercado Pago o recuperá tu cuenta con tu email.",
            code: "NO_CREDITS",
          },
          { status: 402 }
        );
      }

      consumedPaidCreditUserId = resolvedUserId;
    }

    // =========================================================================
    // EJECUCIÓN DEL PIPELINE EN FAL.AI (birefnet/v2 + escena / fondo blanco ML)
    // =========================================================================
    const result = await generateProductPhotoWithFal({
      imageDataUrl,
      styleId,
      aspectRatio,
    });

    // Guardamos el registro en fv_generations
    let generationId = `gen-${Date.now()}`;
    if (supabaseAdmin) {
      const { data: insertedGen } = await supabaseAdmin
        .from("fv_generations")
        .insert({
          user_id: resolvedUserId,
          style: styleId,
          aspect_ratio: aspectRatio,
          is_trial: mode === "trial",
          image_url: result.remoteImageUrl,
        })
        .select("id")
        .maybeSingle();

      if (insertedGen?.id) {
        generationId = `fv-${insertedGen.id}`;
      }

      const { data: userRow } = await supabaseAdmin
        .from("fv_users")
        .select("ai_credits")
        .eq("id", resolvedUserId)
        .maybeSingle();

      remainingCredits = userRow?.ai_credits ?? 0;
    }

    // Éxito: ya no hacemos rollback en el catch
    reservedTrialKeys = null;
    consumedPaidCreditUserId = null;

    return NextResponse.json({
      ok: true,
      generationId,
      userId: resolvedUserId,
      email: resolvedEmail,
      imageDataUrl: result.imageDataUrl,
      remoteImageUrl: result.remoteImageUrl,
      width: result.width,
      height: result.height,
      mimeType: result.mimeType,
      isTransparent: result.isTransparent,
      style: styleId,
      aspectRatio,
      pipeline: result.pipeline,
      isTrial: mode === "trial",
      downloadAllowed: true,
      aiCredits: remainingCredits,
    });
  } catch (err) {
    console.error("[FotoVenta Studio Generate Error]", err);

    // Rollback automático si fal.ai falló: el usuario nunca pierde su crédito ni su prueba
    if (supabaseAdmin && reservedTrialKeys) {
      await releaseFreeTrialSlot(supabaseAdmin, reservedTrialKeys).catch(() => {});
    }

    if (supabaseAdmin && consumedPaidCreditUserId) {
      await supabaseAdmin
        .rpc("fv_increment_ai_credits", {
          p_user_id: consumedPaidCreditUserId,
          p_delta: 1,
          p_unlock_flyers: false,
        })
        .then(undefined, () => {});
    }

    const message =
      err instanceof Error
        ? err.message
        : "No pudimos procesar la foto con IA. Tu crédito no fue descontado; intentá nuevamente.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
