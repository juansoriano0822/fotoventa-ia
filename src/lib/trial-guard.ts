import crypto from "crypto";
import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Tope diario global de pruebas gratuitas de Foto IA para cuidar el saldo de fal.ai */
export const DEFAULT_DAILY_FREE_TRIAL_LIMIT = 70;

/**
 * Lista estricta de dominios de correos temporales / descartables bloqueados para la prueba gratuita.
 */
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "10minutemail.com",
  "10minutemail.net",
  "10minutemail.org",
  "10minemail.com",
  "20minutemail.com",
  "33mail.com",
  "anonaddy.me",
  "binkmail.com",
  "burnermail.io",
  "byom.de",
  "crazymailing.com",
  "deadaddress.com",
  "discard.email",
  "discardmail.com",
  "dispostable.com",
  "dodgeit.com",
  "dodgit.com",
  "dropmail.me",
  "duck.com",
  "e4ward.com",
  "emailondeck.com",
  "emailtemporario.com.br",
  "fakeinbox.com",
  "fakemail.net",
  "fakemailgenerator.com",
  "filzmail.com",
  "getairmail.com",
  "getnada.com",
  "gishpuppy.com",
  "guerrillamail.biz",
  "guerrillamail.com",
  "guerrillamail.de",
  "guerrillamail.info",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamailblock.com",
  "harakirimail.com",
  "inboxalias.com",
  "inboxbear.com",
  "incognitomail.com",
  "incognitomail.org",
  "instant-mail.de",
  "jetable.org",
  "kasmail.com",
  "klzlk.com",
  "mail-temporaire.fr",
  "mailcatch.com",
  "maildrop.cc",
  "mailexpire.com",
  "mailforspam.com",
  "mailhazard.com",
  "mailinator.com",
  "mailinator.net",
  "mailinator.org",
  "mailinator2.com",
  "mailmetrash.com",
  "mailmoat.com",
  "mailnesia.com",
  "mailnull.com",
  "mailsac.com",
  "mailscrap.com",
  "mailshell.com",
  "mailsiphon.com",
  "mailtemp.info",
  "mailtemp.net",
  "mailtothis.com",
  "mintemail.com",
  "moakt.com",
  "moakt.ws",
  "mohmal.com",
  "mt2014.com",
  "mt2015.com",
  "mytemp.email",
  "mytrashmail.com",
  "nada.email",
  "nada.ltd",
  "nospamfor.us",
  "nowmymail.com",
  "objectmail.com",
  "oneoffemail.com",
  "pookmail.com",
  "proxymail.eu",
  "rcpt.at",
  "rppkn.com",
  "sharklasers.com",
  "shieldemail.com",
  "simplelogin.co",
  "simplelogin.com",
  "slopsbox.com",
  "smellfear.com",
  "snakemail.com",
  "sneakemail.com",
  "sofort-mail.de",
  "sogetthis.com",
  "spam4.me",
  "spambog.com",
  "spambog.de",
  "spambog.ru",
  "spambox.us",
  "spamcero.com",
  "spamday.com",
  "spamex.com",
  "spamfree24.org",
  "spamgourmet.com",
  "spamherelots.com",
  "spamhole.com",
  "spaml.com",
  "spammotel.com",
  "spamobox.com",
  "spamspot.com",
  "temp-mail.io",
  "temp-mail.org",
  "temp-mail.ru",
  "tempail.com",
  "tempalias.com",
  "tempe-mail.com",
  "tempemail.biz",
  "tempemail.co.za",
  "tempemail.com",
  "tempemail.net",
  "tempinbox.co.uk",
  "tempinbox.com",
  "tempmail.com",
  "tempmail.de",
  "tempmail.eu",
  "tempmail.io",
  "tempmail.net",
  "tempmail.org",
  "tempmailaddress.com",
  "tempr.email",
  "throwawayemailaddress.com",
  "throwawaymail.com",
  "tmail.ws",
  "tmpmail.net",
  "tmpmail.org",
  "trash-mail.at",
  "trash-mail.com",
  "trash-mail.de",
  "trash2009.com",
  "trashmail.at",
  "trashmail.com",
  "trashmail.de",
  "trashmail.me",
  "trashmail.net",
  "trashmail.org",
  "trashmailer.com",
  "trashymail.com",
  "wegwerfemail.de",
  "wegwerfmail.de",
  "wegwerfmail.net",
  "wegwerfmail.org",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
]);

const DISPOSABLE_PATTERNS = [
  "tempmail",
  "temp-mail",
  "10minut",
  "throwaway",
  "guerrilla",
  "mailinator",
  "yopmail",
  "trashmail",
  "fakemail",
  "disposable",
  "burnermail",
  "mohmal",
  "sharklasers",
];

export interface EmailValidationResult {
  valid: boolean;
  canonicalEmail?: string;
  rawEmail?: string;
  error?: string;
}

/**
 * Valida y normaliza el email para la prueba gratuita:
 * - Rechaza estrictamente alias con '+' (ej. vendedor+1@gmail.com)
 * - Rechaza dominios temporales/descartables
 * - Normaliza puntos en Gmail y googlemail.com -> gmail.com
 */
export function validateAndNormalizeTrialEmail(input: string): EmailValidationResult {
  const raw = (input || "").trim().toLowerCase();
  if (!raw || raw.length > 254) {
    return { valid: false, error: "Ingresá un correo electrónico válido." };
  }

  const parts = raw.split("@");
  if (parts.length !== 2) {
    return { valid: false, error: "Ingresá un correo electrónico válido." };
  }

  const [local, domainRaw] = parts;
  if (!local || !domainRaw || !domainRaw.includes(".")) {
    return { valid: false, error: "Ingresá un correo electrónico válido." };
  }

  if (local.includes("+")) {
    return {
      valid: false,
      error:
        "Por protección anti-abuso, la prueba gratuita no admite correos con alias «+». Usá tu email principal.",
    };
  }

  if (!/^[a-z0-9._-]+$/i.test(local) || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domainRaw)) {
    return { valid: false, error: "El formato del correo electrónico no es válido." };
  }

  const domain = domainRaw === "googlemail.com" ? "gmail.com" : domainRaw;

  if (
    DISPOSABLE_EMAIL_DOMAINS.has(domain) ||
    DISPOSABLE_PATTERNS.some((pattern) => domain.includes(pattern))
  ) {
    return {
      valid: false,
      error:
        "No admitimos correos temporales ni descartables para la prueba gratuita. Usá un correo real (Gmail, Outlook, Yahoo, etc.).",
    };
  }

  const canonicalLocal = domain === "gmail.com" ? local.replace(/\./g, "") : local;
  if (!canonicalLocal) {
    return { valid: false, error: "Ingresá un correo electrónico válido." };
  }

  return {
    valid: true,
    rawEmail: `${local}@${domain}`,
    canonicalEmail: `${canonicalLocal}@${domain}`,
  };
}

export function getTrialDailyLimit(): number {
  const raw = Number(process.env.AI_FREE_TRIAL_DAILY_LIMIT);
  if (Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  return DEFAULT_DAILY_FREE_TRIAL_LIMIT;
}

export function getArgentinaDateKey(now = new Date()): string {
  // Argentina es UTC-3 todo el año (sin horario de verano)
  const arMs = now.getTime() - 3 * 60 * 60 * 1000;
  return new Date(arMs).toISOString().slice(0, 10);
}

function getHashSecret(): string {
  return (
    process.env.TRIAL_HASH_SALT ||
    process.env.MERCADOPAGO_WEBHOOK_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "fotoventa-ia-trial-shield-v1"
  );
}

export function sha256Salted(namespace: string, value: string): string {
  return crypto
    .createHmac("sha256", getHashSecret())
    .update(`${namespace}:${value}`)
    .digest("hex")
    .slice(0, 40);
}

export function extractClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "127.0.0.1";
}

export function isOtpEmailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export function createSignedOtpToken(canonicalEmail: string, code: string): {
  token: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const sig = crypto
    .createHmac("sha256", getHashSecret())
    .update(`fv-otp:${canonicalEmail}:${code}:${expiresAt}`)
    .digest("hex");
  return { token: `${expiresAt}.${sig}`, expiresAt };
}

export function verifySignedOtpToken(
  canonicalEmail: string,
  code: string,
  token: string
): boolean {
  const cleanCode = (code || "").trim();
  if (!/^\d{6}$/.test(cleanCode) || !token || !token.includes(".")) return false;
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp || !sig) return false;

  const expected = crypto
    .createHmac("sha256", getHashSecret())
    .update(`fv-otp:${canonicalEmail}:${cleanCode}:${exp}`)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  } catch {
    return false;
  }
}

export interface DailyBudgetStatus {
  dateKey: string;
  usedToday: number;
  limit: number;
  remainingToday: number;
}

export interface TrialKeys {
  dayId: string;
  emailId: string;
  ipId: string;
  fpId: string;
}

export function buildTrialKeys(params: {
  dateKey: string;
  canonicalEmail: string;
  clientIp: string;
  fingerprint: string;
}): TrialKeys {
  const fpClean = (params.fingerprint || "unknown-fp").trim().slice(0, 128);
  return {
    dayId: `fv_trial:day:${params.dateKey}`,
    emailId: `fv_trial:email:${sha256Salted("email", params.canonicalEmail)}`,
    ipId: `fv_trial:ip:${sha256Salted("ip", params.clientIp)}`,
    fpId: `fv_trial:fp:${sha256Salted("fp", fpClean)}`,
  };
}

export async function getDailyTrialBudget(
  supabaseAdmin: SupabaseClient
): Promise<DailyBudgetStatus> {
  const dateKey = getArgentinaDateKey();
  const limit = getTrialDailyLimit();
  const dayRowId = `fv_trial:day:${dateKey}`;

  const { data } = await supabaseAdmin
    .from("fv_users")
    .select("trial_counter")
    .eq("id", dayRowId)
    .maybeSingle();

  const usedToday = data?.trial_counter ?? 0;
  return {
    dateKey,
    usedToday,
    limit,
    remainingToday: Math.max(0, limit - usedToday),
  };
}

export type TrialBlockCode =
  | "DAILY_LIMIT"
  | "EMAIL_USED"
  | "DEVICE_USED"
  | "IP_USED"
  | "USER_USED";

export function getTrialBlockMessage(code: TrialBlockCode, dailyLimit: number): string {
  switch (code) {
    case "DAILY_LIMIT":
      return `Se alcanzó el cupo diario de ${dailyLimit} pruebas gratuitas de Foto IA por hoy. Volvé mañana o llevá el Pack Prueba (10 fotos + Flyers ilimitados) por $2.900 ARS.`;
    case "EMAIL_USED":
      return "Este correo ya utilizó su prueba gratuita de Foto IA. Elegí un pack en pesos con Mercado Pago para seguir generando fotos de catálogo.";
    case "DEVICE_USED":
      return "Ya registramos una prueba gratuita de Foto IA desde este dispositivo. Comprá un pack desde $2.900 ARS (10 fotos + Flyers ilimitados).";
    case "IP_USED":
      return "Ya se utilizó la prueba gratuita de Foto IA desde tu conexión actual. Podés cargar el Pack Prueba (10 fotos) desde $2.900 ARS con Mercado Pago.";
    case "USER_USED":
      return "Tu cuenta ya utilizó su foto gratuita con IA. Cargá un pack en Mercado Pago para seguir creando fotos profesionales.";
  }
}

export interface TrialEligibilityResult {
  allowed: boolean;
  reason?: string;
  code?: TrialBlockCode;
  budget: DailyBudgetStatus;
  keys: TrialKeys;
}

/**
 * Verifica todas las capas anti-abuso en Supabase (fv_users y fv_generations):
 * 1. Fusible diario global (máx 70 pruebas/día)
 * 2. Hash del email normalizado
 * 3. Hash de huella de dispositivo
 * 4. Hash de IP
 * 5. Historial previo del userId
 */
export async function checkFreeTrialEligibility(
  supabaseAdmin: SupabaseClient,
  params: {
    canonicalEmail: string;
    clientIp: string;
    fingerprint: string;
    userId: string;
  }
): Promise<TrialEligibilityResult> {
  const budget = await getDailyTrialBudget(supabaseAdmin);
  const keys = buildTrialKeys({
    dateKey: budget.dateKey,
    canonicalEmail: params.canonicalEmail,
    clientIp: params.clientIp,
    fingerprint: params.fingerprint,
  });

  if (budget.remainingToday <= 0) {
    return {
      allowed: false,
      code: "DAILY_LIMIT",
      reason: getTrialBlockMessage("DAILY_LIMIT", budget.limit),
      budget,
      keys,
    };
  }

  const { data: existingMarkers } = await supabaseAdmin
    .from("fv_users")
    .select("id, trial_counter")
    .in("id", [keys.emailId, keys.ipId, keys.fpId]);

  const usedSet = new Set(
    (existingMarkers || [])
      .filter((row) => (row.trial_counter ?? 0) > 0)
      .map((row) => row.id)
  );

  if (usedSet.has(keys.emailId)) {
    return {
      allowed: false,
      code: "EMAIL_USED",
      reason: getTrialBlockMessage("EMAIL_USED", budget.limit),
      budget,
      keys,
    };
  }

  if (usedSet.has(keys.fpId)) {
    return {
      allowed: false,
      code: "DEVICE_USED",
      reason: getTrialBlockMessage("DEVICE_USED", budget.limit),
      budget,
      keys,
    };
  }

  if (usedSet.has(keys.ipId)) {
    return {
      allowed: false,
      code: "IP_USED",
      reason: getTrialBlockMessage("IP_USED", budget.limit),
      budget,
      keys,
    };
  }

  if (params.userId) {
    const { data: priorTrial } = await supabaseAdmin
      .from("fv_generations")
      .select("id")
      .eq("user_id", params.userId)
      .eq("is_trial", true)
      .limit(1)
      .maybeSingle();

    if (priorTrial) {
      return {
        allowed: false,
        code: "USER_USED",
        reason: getTrialBlockMessage("USER_USED", budget.limit),
        budget,
        keys,
      };
    }
  }

  return { allowed: true, budget, keys };
}

/**
 * Reserva atómicamente los marcadores de prueba gratuita antes de invocar fal.ai.
 * Usa la función RPC `fv_reserve_trial_slot` (con lock por día) para impedir race conditions.
 */
export async function reserveFreeTrialSlot(
  supabaseAdmin: SupabaseClient,
  keys: TrialKeys,
  dailyLimit: number,
  currentUsedToday: number
): Promise<{ ok: boolean; code?: TrialBlockCode }> {
  const { data: rpcResult, error: rpcError } = await supabaseAdmin.rpc(
    "fv_reserve_trial_slot",
    {
      p_day_id: keys.dayId,
      p_email_id: keys.emailId,
      p_ip_id: keys.ipId,
      p_fp_id: keys.fpId,
      p_daily_limit: dailyLimit,
    }
  );

  if (!rpcError && typeof rpcResult === "string") {
    if (rpcResult === "OK") return { ok: true };
    return { ok: false, code: rpcResult as TrialBlockCode };
  }

  // Fallback seguro si el usuario aún no ejecutó las funciones RPC
  const nowIso = new Date().toISOString();
  await supabaseAdmin.from("fv_users").upsert(
    [
      {
        id: keys.dayId,
        email: null,
        ai_credits: 0,
        flyers_unlimited: false,
        trial_counter: currentUsedToday + 1,
        updated_at: nowIso,
      },
      {
        id: keys.emailId,
        email: null,
        ai_credits: 0,
        flyers_unlimited: false,
        trial_counter: 1,
        updated_at: nowIso,
      },
      {
        id: keys.ipId,
        email: null,
        ai_credits: 0,
        flyers_unlimited: false,
        trial_counter: 1,
        updated_at: nowIso,
      },
      {
        id: keys.fpId,
        email: null,
        ai_credits: 0,
        flyers_unlimited: false,
        trial_counter: 1,
        updated_at: nowIso,
      },
    ],
    { onConflict: "id" }
  );

  return { ok: true };
}

/**
 * Libera los marcadores si fal.ai falla al procesar la imagen para que un usuario legítimo no pierda su intento.
 */
export async function releaseFreeTrialSlot(
  supabaseAdmin: SupabaseClient,
  keys: TrialKeys
): Promise<void> {
  const { error: rpcError } = await supabaseAdmin.rpc("fv_release_trial_slot", {
    p_day_id: keys.dayId,
    p_email_id: keys.emailId,
    p_ip_id: keys.ipId,
    p_fp_id: keys.fpId,
  });

  if (!rpcError) return;

  const { data: dayRow } = await supabaseAdmin
    .from("fv_users")
    .select("trial_counter")
    .eq("id", keys.dayId)
    .maybeSingle();

  const nextCount = Math.max(0, (dayRow?.trial_counter ?? 1) - 1);
  const nowIso = new Date().toISOString();

  await supabaseAdmin
    .from("fv_users")
    .update({ trial_counter: nextCount, updated_at: nowIso })
    .eq("id", keys.dayId);

  await supabaseAdmin
    .from("fv_users")
    .update({ trial_counter: 0, updated_at: nowIso })
    .in("id", [keys.emailId, keys.ipId, keys.fpId]);
}

export async function userHasApprovedPayment(
  supabaseAdmin: SupabaseClient,
  userId: string
): Promise<boolean> {
  if (!userId) return false;
  const { data } = await supabaseAdmin
    .from("fv_payments")
    .select("mp_payment_id")
    .eq("user_id", userId)
    .eq("status", "approved")
    .limit(1)
    .maybeSingle();

  return Boolean(data?.mp_payment_id);
}
