import { NextRequest, NextResponse } from "next/server";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { PACK_MAP, PackId } from "@/lib/pricing";
import { getSupabaseAdminClient } from "@/lib/supabase";

/**
 * Crea una preferencia de Mercado Pago Checkout Pro en ARS para cualquiera de los 3 packs.
 * Vincula la compra al email del comerciante para sincronizar entre celular y PC.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const packId = body.packId as PackId;
    const rawUserId =
      typeof body.userId === "string" && body.userId.trim()
        ? body.userId.trim().slice(0, 100)
        : `fv_usr_${Date.now()}`;
    const rawEmail =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    const pack = PACK_MAP[packId];
    if (!pack) {
      return NextResponse.json({ error: "Pack no válido." }, { status: 400 });
    }

    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return NextResponse.json(
        {
          error:
            "Ingresá un correo válido antes de pagar para vincular tus créditos a tu cuenta.",
        },
        { status: 400 }
      );
    }

    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!accessToken) {
      return NextResponse.json(
        {
          error:
            "Mercado Pago no está configurado en el servidor (falta MERCADOPAGO_ACCESS_TOKEN).",
        },
        { status: 503 }
      );
    }

    // Si este email ya existe en fv_users, consolidamos en su mismo userId
    let canonicalUserId = rawUserId;
    const supabaseAdmin = getSupabaseAdminClient();
    if (supabaseAdmin) {
      const { data: existingByEmail } = await supabaseAdmin
        .from("fv_users")
        .select("id")
        .not("id", "like", "fv_trial:%")
        .ilike("email", rawEmail)
        .order("ai_credits", { ascending: false })
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingByEmail?.id) {
        canonicalUserId = existingByEmail.id;
      } else {
        await supabaseAdmin.from("fv_users").upsert(
          {
            id: canonicalUserId,
            email: rawEmail,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );
      }
    }

    const origin = (
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000"
    ).replace(/\/$/, "");

    const client = new MercadoPagoConfig({ accessToken });
    const preference = new Preference(client);

    const externalReference = `${canonicalUserId}::${pack.id}`;

    const response = await preference.create({
      body: {
        items: [
          {
            id: pack.id,
            title: `FotoVenta IA — ${pack.title} (${pack.credits} fotos IA + Flyers ilimitados)`,
            description: pack.subtitle,
            quantity: 1,
            currency_id: "ARS",
            unit_price: pack.priceArs,
          },
        ],
        payer: { email: rawEmail },
        metadata: {
          user_id: canonicalUserId,
          pack_id: pack.id,
          buyer_email: rawEmail,
        },
        external_reference: externalReference,
        back_urls: {
          success: `${origin}/pago/resultado?status=approved&pack=${pack.id}`,
          pending: `${origin}/pago/resultado?status=pending&pack=${pack.id}`,
          failure: `${origin}/pago/resultado?status=failure&pack=${pack.id}`,
        },
        auto_return: "approved",
        notification_url: `${origin}/api/mercadopago/webhook`,
        statement_descriptor: "FOTOVENTA IA",
      },
    });

    return NextResponse.json({
      initPoint: response.init_point,
      sandboxInitPoint: response.sandbox_init_point,
      preferenceId: response.id,
      canonicalUserId,
      pack,
    });
  } catch (err) {
    console.error("[FotoVenta MP Checkout Error]", err);
    return NextResponse.json(
      {
        error:
          "No pudimos iniciar Mercado Pago en este momento. Intentá nuevamente en unos segundos.",
      },
      { status: 500 }
    );
  }
}
