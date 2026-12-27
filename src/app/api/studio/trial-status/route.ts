import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";
import {
  getDailyTrialBudget,
  getTrialDailyLimit,
  getArgentinaDateKey,
  isOtpEmailEnabled,
} from "@/lib/trial-guard";

export async function GET() {
  const supabaseAdmin = getSupabaseAdminClient();
  const limit = getTrialDailyLimit();
  const otpRequired = isOtpEmailEnabled();

  if (!supabaseAdmin) {
    return NextResponse.json({
      dateKey: getArgentinaDateKey(),
      usedToday: 0,
      limit,
      remainingToday: limit,
      otpRequired,
      configured: false,
    });
  }

  try {
    const budget = await getDailyTrialBudget(supabaseAdmin);
    return NextResponse.json({
      ...budget,
      otpRequired,
      configured: true,
    });
  } catch (err) {
    console.error("[FotoVenta Trial Status Error]", err);
    return NextResponse.json({
      dateKey: getArgentinaDateKey(),
      usedToday: 0,
      limit,
      remainingToday: limit,
      otpRequired,
      configured: true,
    });
  }
}
