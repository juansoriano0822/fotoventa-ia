import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { userHasApprovedPayment } from "@/lib/trial-guard";

/**
 * Sincroniza el saldo de créditos IA, Flyers ilimitados e historial de fotos generadas
 * desde Supabase hacia el navegador del comerciante.
 */
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ synced: false });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ synced: false });
  }

  const { data } = await supabaseAdmin
    .from("fv_users")
    .select("email, ai_credits, flyers_unlimited")
    .eq("id", userId)
    .maybeSingle();

  if (!data) {
    return NextResponse.json({
      synced: true,
      exists: false,
      hasPaidPurchase: false,
      flyersUnlimited: false,
      generations: [],
    });
  }

  const [hasPaidPurchase, gensRes] = await Promise.all([
    userHasApprovedPayment(supabaseAdmin, userId),
    supabaseAdmin
      .from("fv_generations")
      .select("id, style, aspect_ratio, is_trial, image_url, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(24),
  ]);

  const gens = gensRes.data || [];
  const usedFreeTrial = gens.some((g) => Boolean(g.is_trial));

  return NextResponse.json({
    synced: true,
    exists: true,
    email: data.email ?? undefined,
    aiCredits: data.ai_credits ?? 0,
    flyersUnlimited: Boolean(data.flyers_unlimited || hasPaidPurchase),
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
}
