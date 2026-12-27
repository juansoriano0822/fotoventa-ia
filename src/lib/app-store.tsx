"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { FREE_FLYER_DOWNLOADS_LIMIT } from "./pricing";
import type { AspectRatioId, StudioStyleId } from "./studio-styles";

export interface SavedGeneration {
  id: string;
  style: StudioStyleId | string;
  aspectRatio: AspectRatioId;
  imageUrl: string;
  createdAt: string;
  isTrial: boolean;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface AppContextValue {
  hydrated: boolean;
  userId: string;
  email: string;
  aiCredits: number;
  flyersUnlimited: boolean;
  hasPaidPurchase: boolean;
  usedFreeTrial: boolean;
  freeFlyersUsed: number;
  remainingFreeFlyers: number;
  canDownloadFlyer: boolean;
  generations: SavedGeneration[];
  pendingFlyerImage: string | null;
  recoverModalOpen: boolean;
  installModalOpen: boolean;
  canNativeInstall: boolean;
  isInstalledPwa: boolean;
  isIosDevice: boolean;
  setEmailLocal: (email: string) => void;
  setPendingFlyerImage: (dataUrl: string | null) => void;
  recordFreeFlyerDownload: () => void;
  applyServerSnapshot: (patch: {
    userId?: string;
    email?: string;
    aiCredits?: number;
    flyersUnlimited?: boolean;
    hasPaidPurchase?: boolean;
    usedFreeTrial?: boolean;
    generations?: SavedGeneration[];
  }) => void;
  addLocalGeneration: (gen: SavedGeneration) => void;
  refreshFromServer: (overrideUserId?: string) => Promise<void>;
  recoverAccountByEmail: (emailInput: string) => Promise<{
    found: boolean;
    message?: string;
    aiCredits?: number;
    flyersUnlimited?: boolean;
  }>;
  openRecoverModal: () => void;
  closeRecoverModal: () => void;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  triggerPwaInstall: () => Promise<"accepted" | "dismissed" | "manual">;
}

const STORAGE_USER_ID = "fotoventa_user_id_v1";
const STORAGE_EMAIL = "fotoventa_email_v1";
const STORAGE_FREE_FLYERS = "fotoventa_free_flyers_v1";
const STORAGE_STATE = "fotoventa_state_v1";
const SESSION_FLYER_IMG = "fotoventa_pending_flyer_img";

const AppContext = createContext<AppContextValue | null>(null);

function generateClientUserId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `fv_usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `fv_usr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [aiCredits, setAiCredits] = useState(0);
  const [flyersUnlimited, setFlyersUnlimited] = useState(false);
  const [hasPaidPurchase, setHasPaidPurchase] = useState(false);
  const [usedFreeTrial, setUsedFreeTrial] = useState(false);
  const [freeFlyersUsed, setFreeFlyersUsed] = useState(0);
  const [generations, setGenerations] = useState<SavedGeneration[]>([]);
  const [pendingFlyerImage, setPendingFlyerImageState] = useState<string | null>(null);
  const [recoverModalOpen, setRecoverModalOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [isInstalledPwa, setIsInstalledPwa] = useState(false);
  const [isIosDevice, setIsIosDevice] = useState(false);

  const persistSnapshot = useCallback(
    (next: {
      userId?: string;
      email?: string;
      aiCredits?: number;
      flyersUnlimited?: boolean;
      hasPaidPurchase?: boolean;
      usedFreeTrial?: boolean;
    }) => {
      try {
        if (next.userId) localStorage.setItem(STORAGE_USER_ID, next.userId);
        if (typeof next.email === "string") localStorage.setItem(STORAGE_EMAIL, next.email);
        const existingRaw = localStorage.getItem(STORAGE_STATE);
        const existing = existingRaw ? JSON.parse(existingRaw) : {};
        localStorage.setItem(
          STORAGE_STATE,
          JSON.stringify({
            ...existing,
            ...(typeof next.aiCredits === "number" ? { aiCredits: next.aiCredits } : {}),
            ...(typeof next.flyersUnlimited === "boolean"
              ? { flyersUnlimited: next.flyersUnlimited }
              : {}),
            ...(typeof next.hasPaidPurchase === "boolean"
              ? { hasPaidPurchase: next.hasPaidPurchase }
              : {}),
            ...(typeof next.usedFreeTrial === "boolean"
              ? { usedFreeTrial: next.usedFreeTrial }
              : {}),
          })
        );
      } catch {
        // Ignorar errores de cuota de localStorage
      }
    },
    []
  );

  const applyServerSnapshot = useCallback(
    (patch: {
      userId?: string;
      email?: string;
      aiCredits?: number;
      flyersUnlimited?: boolean;
      hasPaidPurchase?: boolean;
      usedFreeTrial?: boolean;
      generations?: SavedGeneration[];
    }) => {
      if (patch.userId) setUserId(patch.userId);
      if (typeof patch.email === "string" && patch.email) setEmail(patch.email);
      if (typeof patch.aiCredits === "number") setAiCredits(patch.aiCredits);
      if (typeof patch.flyersUnlimited === "boolean") {
        setFlyersUnlimited(patch.flyersUnlimited);
      }
      if (typeof patch.hasPaidPurchase === "boolean") {
        setHasPaidPurchase(patch.hasPaidPurchase);
      }
      if (typeof patch.usedFreeTrial === "boolean") {
        setUsedFreeTrial(patch.usedFreeTrial);
      }
      if (Array.isArray(patch.generations)) {
        setGenerations(patch.generations);
      }
      persistSnapshot(patch);
    },
    [persistSnapshot]
  );

  const refreshFromServer = useCallback(
    async (overrideUserId?: string) => {
      const targetId = overrideUserId || userId;
      if (!targetId) return;
      try {
        const res = await fetch(
          `/api/user/status?userId=${encodeURIComponent(targetId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data?.synced && data?.exists) {
          applyServerSnapshot({
            email: data.email || undefined,
            aiCredits: typeof data.aiCredits === "number" ? data.aiCredits : 0,
            flyersUnlimited: Boolean(data.flyersUnlimited),
            hasPaidPurchase: Boolean(data.hasPaidPurchase),
            usedFreeTrial: Boolean(data.usedFreeTrial),
            generations: Array.isArray(data.generations) ? data.generations : [],
          });
        }
      } catch {
        // Offline o error transitorio
      }
    },
    [applyServerSnapshot, userId]
  );

  // Hidratación inicial sin registro + Service Worker + PWA install events
  useEffect(() => {
    let uid = "";
    try {
      uid = localStorage.getItem(STORAGE_USER_ID) || "";
      if (!uid) {
        uid = generateClientUserId();
        localStorage.setItem(STORAGE_USER_ID, uid);
      }
      setUserId(uid);

      const savedEmail = localStorage.getItem(STORAGE_EMAIL) || "";
      if (savedEmail) setEmail(savedEmail);

      const flyersCount = Number(localStorage.getItem(STORAGE_FREE_FLYERS) || "0");
      if (Number.isFinite(flyersCount) && flyersCount >= 0) {
        setFreeFlyersUsed(flyersCount);
      }

      const cachedRaw = localStorage.getItem(STORAGE_STATE);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (typeof parsed.aiCredits === "number") setAiCredits(parsed.aiCredits);
        if (typeof parsed.flyersUnlimited === "boolean") {
          setFlyersUnlimited(parsed.flyersUnlimited);
        }
        if (typeof parsed.hasPaidPurchase === "boolean") {
          setHasPaidPurchase(parsed.hasPaidPurchase);
        }
        if (typeof parsed.usedFreeTrial === "boolean") {
          setUsedFreeTrial(parsed.usedFreeTrial);
        }
      }

      const pendingImg = sessionStorage.getItem(SESSION_FLYER_IMG);
      if (pendingImg) setPendingFlyerImageState(pendingImg);
    } catch {
      uid = generateClientUserId();
      setUserId(uid);
    }

    setHydrated(true);

    // Sincronización inicial con Supabase en segundo plano
    if (uid) {
      fetch(`/api/user/status?userId=${encodeURIComponent(uid)}`, {
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.synced && data?.exists) {
            applyServerSnapshot({
              email: data.email || undefined,
              aiCredits: typeof data.aiCredits === "number" ? data.aiCredits : 0,
              flyersUnlimited: Boolean(data.flyersUnlimited),
              hasPaidPurchase: Boolean(data.hasPaidPurchase),
              usedFreeTrial: Boolean(data.usedFreeTrial),
              generations: Array.isArray(data.generations) ? data.generations : [],
            });
          }
        })
        .catch(() => {});
    }

    // Registro del Service Worker PWA
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Detección de PWA instalada y plataforma iOS
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalledPwa(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIosDevice(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalledPwa(true);
      setDeferredPrompt(null);
      setInstallModalOpen(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [applyServerSnapshot]);

  const setEmailLocal = useCallback((nextEmail: string) => {
    const clean = nextEmail.trim().toLowerCase();
    setEmail(clean);
    try {
      localStorage.setItem(STORAGE_EMAIL, clean);
    } catch {
      // Ignorar
    }
  }, []);

  const setPendingFlyerImage = useCallback((dataUrl: string | null) => {
    setPendingFlyerImageState(dataUrl);
    try {
      if (dataUrl) {
        sessionStorage.setItem(SESSION_FLYER_IMG, dataUrl);
      } else {
        sessionStorage.removeItem(SESSION_FLYER_IMG);
      }
    } catch {
      // Ignorar si excede sessionStorage (queda igual en memoria React)
    }
  }, []);

  const recordFreeFlyerDownload = useCallback(() => {
    setFreeFlyersUsed((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(STORAGE_FREE_FLYERS, String(next));
      } catch {
        // Ignorar
      }
      return next;
    });
  }, []);

  const addLocalGeneration = useCallback((gen: SavedGeneration) => {
    setGenerations((prev) => [gen, ...prev.filter((g) => g.id !== gen.id)].slice(0, 24));
  }, []);

  const recoverAccountByEmail = useCallback(
    async (emailInput: string) => {
      const res = await fetch("/api/user/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "No pudimos buscar tu cuenta.");
      }

      if (!data.found) {
        return { found: false, message: data.message };
      }

      applyServerSnapshot({
        userId: data.userId,
        email: data.email,
        aiCredits: data.aiCredits ?? 0,
        flyersUnlimited: Boolean(data.flyersUnlimited),
        hasPaidPurchase: Boolean(data.hasPaidPurchase),
        usedFreeTrial: Boolean(data.usedFreeTrial),
        generations: Array.isArray(data.generations) ? data.generations : [],
      });

      return {
        found: true,
        aiCredits: data.aiCredits ?? 0,
        flyersUnlimited: Boolean(data.flyersUnlimited),
      };
    },
    [applyServerSnapshot]
  );

  const triggerPwaInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "manual"
  > => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsInstalledPwa(true);
        setDeferredPrompt(null);
      }
      return choice.outcome;
    }
    setInstallModalOpen(true);
    return "manual";
  }, [deferredPrompt]);

  const remainingFreeFlyers = Math.max(
    0,
    FREE_FLYER_DOWNLOADS_LIMIT - freeFlyersUsed
  );
  const canDownloadFlyer = flyersUnlimited || remainingFreeFlyers > 0;

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      userId,
      email,
      aiCredits,
      flyersUnlimited,
      hasPaidPurchase,
      usedFreeTrial,
      freeFlyersUsed,
      remainingFreeFlyers,
      canDownloadFlyer,
      generations,
      pendingFlyerImage,
      recoverModalOpen,
      installModalOpen,
      canNativeInstall: Boolean(deferredPrompt),
      isInstalledPwa,
      isIosDevice,
      setEmailLocal,
      setPendingFlyerImage,
      recordFreeFlyerDownload,
      applyServerSnapshot,
      addLocalGeneration,
      refreshFromServer,
      recoverAccountByEmail,
      openRecoverModal: () => setRecoverModalOpen(true),
      closeRecoverModal: () => setRecoverModalOpen(false),
      openInstallModal: () => setInstallModalOpen(true),
      closeInstallModal: () => setInstallModalOpen(false),
      triggerPwaInstall,
    }),
    [
      hydrated,
      userId,
      email,
      aiCredits,
      flyersUnlimited,
      hasPaidPurchase,
      usedFreeTrial,
      freeFlyersUsed,
      remainingFreeFlyers,
      canDownloadFlyer,
      generations,
      pendingFlyerImage,
      recoverModalOpen,
      installModalOpen,
      deferredPrompt,
      isInstalledPwa,
      isIosDevice,
      setEmailLocal,
      setPendingFlyerImage,
      recordFreeFlyerDownload,
      applyServerSnapshot,
      addLocalGeneration,
      refreshFromServer,
      recoverAccountByEmail,
      triggerPwaInstall,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppStore debe usarse dentro de <AppProvider>");
  }
  return ctx;
}
