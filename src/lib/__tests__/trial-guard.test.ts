import { describe, expect, it } from "vitest";
import {
  buildTrialKeys,
  createSignedOtpToken,
  DEFAULT_DAILY_FREE_TRIAL_LIMIT,
  getArgentinaDateKey,
  sha256Salted,
  validateAndNormalizeTrialEmail,
  verifySignedOtpToken,
} from "../trial-guard";

describe("trial-guard anti-abuse shield", () => {
  it("uses 20 free trials per day as default global fuse", () => {
    expect(DEFAULT_DAILY_FREE_TRIAL_LIMIT).toBe(20);
  });

  it("rejects disposable email domains and temporary patterns", () => {
    expect(validateAndNormalizeTrialEmail("test@yopmail.com").valid).toBe(false);
    expect(validateAndNormalizeTrialEmail("abc@10minutemail.com").valid).toBe(false);
    expect(validateAndNormalizeTrialEmail("foo@mailinator.com").valid).toBe(false);
    expect(validateAndNormalizeTrialEmail("bar@super-tempmail.xyz").valid).toBe(false);
  });

  it("strictly rejects + subaddress aliases", () => {
    const res = validateAndNormalizeTrialEmail("vendedor+prueba1@gmail.com");
    expect(res.valid).toBe(false);
    expect(res.error).toContain("+");
  });

  it("canonicalizes Gmail dots and googlemail.com domain", () => {
    const a = validateAndNormalizeTrialEmail("J.u.a.n.Perez@gmail.com");
    const b = validateAndNormalizeTrialEmail("juanperez@googlemail.com");
    expect(a.valid).toBe(true);
    expect(b.valid).toBe(true);
    expect(a.canonicalEmail).toBe("juanperez@gmail.com");
    expect(b.canonicalEmail).toBe("juanperez@gmail.com");
  });

  it("accepts standard non-disposable providers", () => {
    const res = validateAndNormalizeTrialEmail("tienda.norte@hotmail.com");
    expect(res.valid).toBe(true);
    expect(res.canonicalEmail).toBe("tienda.norte@hotmail.com");
  });

  it("computes Argentina UTC-3 date key accurately across midnight UTC", () => {
    // 2026-05-10 01:30 UTC === 2026-05-09 22:30 en Argentina (UTC-3)
    const key = getArgentinaDateKey(new Date("2026-05-10T01:30:00.000Z"));
    expect(key).toBe("2026-05-09");
  });

  it("creates and validates signed 6-digit OTP tokens", () => {
    const { token } = createSignedOtpToken("comercio@gmail.com", "482910");
    expect(verifySignedOtpToken("comercio@gmail.com", "482910", token)).toBe(true);
    expect(verifySignedOtpToken("comercio@gmail.com", "000000", token)).toBe(false);
    expect(verifySignedOtpToken("otro@gmail.com", "482910", token)).toBe(false);
  });

  it("namespaces salted hashes and builds fv_trial:* keys", () => {
    const hEmail = sha256Salted("email", "demo@gmail.com");
    const hIp = sha256Salted("ip", "demo@gmail.com");
    expect(hEmail).not.toBe(hIp);
    expect(hEmail.length).toBe(40);

    const keys = buildTrialKeys({
      dateKey: "2026-05-09",
      canonicalEmail: "demo@gmail.com",
      clientIp: "181.10.20.30",
      fingerprint: "fvfp_12345678",
    });
    expect(keys.dayId).toBe("fv_trial:day:2026-05-09");
    expect(keys.emailId.startsWith("fv_trial:email:")).toBe(true);
    expect(keys.ipId.startsWith("fv_trial:ip:")).toBe(true);
    expect(keys.fpId.startsWith("fv_trial:fp:")).toBe(true);
  });
});
