import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { userHasApprovedPayment } from "@/lib/trial-guard";

/**
 * Botón «Ya compré / Recuperar créditos»:
 * Permite sincronizar créditos IA, Flyers ilimitados e historial entre celular y PC
 * ingresando únicamente el email usado al comprar o probar, sin contraseñas.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawEmail =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return NextResponse.json(
        { error: "Ingresá un correo electrónico válido." },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdminClient();
    if (!supabaseAdmin) {
      return NextResponse.json(
        {
          error:
            "La base de datos de sincronización aún no está configurada en el servidor.",
        },
        { status: 503 }
      );
    }

    // Buscamos todas las cuentas reales vinculadas al email (excluyendo filas fv_trial:*)
    const { data: rows, error } = await supabaseAdmin
      .from("fv_users")
      .select("id, email, ai_credits, flyers_unlimited, updated_at")
      .not("id", "like", "fv_trial:%")
      .ilike("email", rawEmail)
      .order("ai_credits", { ascending: false })
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("[FotoVenta Recover Error]", error);
      return NextResponse.json(
        { error: "No pudimos consultar tu cuenta. Intentá nuevamente." },
        { status: 500 }
      );
    }

    if (!rows || rows.length === 0) {
      return NextResponse.json({
        found: false,
        message:
          "No encontramos créditos ni compras asociadas a ese email. Revisá si usaste otro correo en Mercado Pago o escribinos desde Contacto.",
      });
    }

    const primary = rows[0];
    let totalCredits = primary.ai_credits ?? 0;
    let flyersUnlimited = Boolean(primary.flyers_unlimited);

    // Consolidamos si existieran varias filas antiguas con el mismo email
    if (rows.length > 1) {
      for (let i = 1; i < rows.length; i++) {
        totalCredits += rows[i].ai_credits ?? 0;
        if (rows[i].flyers_unlimited) flyersUnlimited = true;
      }

      await supabaseAdmin
        .from("fv_users")
        .update({
          ai_credits: totalCredits,
          flyers_unlimited: flyersUnlimited,
          updated_at: new Date().toISOString(),
        })
        .eq("id", primary.id);

      const secondaryIds = rows.slice(1).map((r) => r.id);
      await supabaseAdmin
        .from("fv_users")
        .update({ ai_credits: 0, flyers_unlimited: false })
        .in("id", secondaryIds);

      await supabaseAdmin
        .from("fv_generations")
        .update({ user_id: primary.id })
        .in("user_id", secondaryIds);

      await supabaseAdmin
        .from("fv_payments")
        .update({ user_id: primary.id })
        .in("user_id", secondaryIds);
    }

    const [hasPaidPurchase, gensRes] = await Promise.all([
      userHasApprovedPayment(supabaseAdmin, primary.id),
      supabaseAdmin
        .from("fv_generations")
        .select("id, style, aspect_ratio, is_trial, image_url, created_at")
        .eq("user_id", primary.id)
        .order("created_at", { ascending: false })
        .limit(24),
    ]);

    const gens = gensRes.data || [];
    const usedFreeTrial = gens.some((g) => Boolean(g.is_trial));
    const finalFlyersUnlimited = Boolean(flyersUnlimited || hasPaidPurchase);

    return NextResponse.json({
      found: true,
      userId: primary.id,
      email: primary.email || rawEmail,
      aiCredits: totalCredits,
      flyersUnlimited: finalFlyersUnlimited,
      hasPaidPurchase,
      usedFreeTrial,
      generations: gens
        .filter((g) => Boolean(g.image_url))
        .map((g) => ({
          id: `fv-${g.id}`,
          style: g.style,
          aspectRatio: g.aspect_ratio === "9:16" ? "9:16" : "1:1",
          imageUrl: g.image_url as string,
          createdAt: g.created_at,
          isTrial: Boolean(g.is_trial),
        })),
    });
  } catch (err) {
    console.error("[FotoVenta Recover Unexpected Error]", err);
    return NextResponse.json(
      { error: "Error inesperado al recuperar tus créditos." },
      { status: 500 }
    );
  }
}
