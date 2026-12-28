export type PackId = "pack_prueba" | "pack_emprendedor" | "pack_comercio";

export interface CreditPack {
  id: PackId;
  title: string;
  badge?: string;
  subtitle: string;
  credits: number;
  priceArs: number;
  flyersUnlimited: boolean;
  highlight?: boolean;
  features: string[];
}

export const FREE_FLYER_DOWNLOADS_LIMIT = 3;

function readEnvPrice(envVal: string | undefined, fallback: number): number {
  const parsed = Number(envVal);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "pack_prueba",
    title: "Pack Prueba",
    subtitle: "Ideal para probar con tus primeros productos",
    credits: 10,
    priceArs: readEnvPrice(process.env.NEXT_PUBLIC_PRICE_PACK_PRUEBA, 2900),
    flyersUnlimited: true,
    features: [
      "10 fotos de producto con IA en alta definición",
      "Los 5 estilos en 1 clic (Mercado Libre, Estudio, Gastro, Urbano y Sin Fondo PNG)",
      "Formatos 1:1 y 9:16 listos para publicar",
      "Creador de Flyers Sin IA ilimitado",
      "Los créditos no vencen nunca",
    ],
  },
  {
    id: "pack_emprendedor",
    title: "Pack Emprendedor",
    badge: "Más elegido",
    subtitle: "El favorito de tiendas de Instagram y Mercado Libre",
    credits: 30,
    priceArs: readEnvPrice(process.env.NEXT_PUBLIC_PRICE_PACK_EMPRENDEDOR, 6900),
    flyersUnlimited: true,
    highlight: true,
    features: [
      "30 fotos de producto con IA en alta definición",
      "Ahorrás más de 20% por foto frente al Pack Prueba",
      "Fondo blanco puro #FFFFFF aprobado por Mercado Libre",
      "Creador de Flyers Sin IA ilimitado",
      "Sincronización entre celular y PC con tu email",
    ],
  },
  {
    id: "pack_comercio",
    title: "Pack Comercio",
    badge: "Mejor precio por foto",
    subtitle: "Para catálogos completos, locales y mayoristas",
    credits: 80,
    priceArs: readEnvPrice(process.env.NEXT_PUBLIC_PRICE_PACK_COMERCIO, 14900),
    flyersUnlimited: true,
    features: [
      "80 fotos de producto con IA en alta definición",
      "Ahorrás más de 35% por foto de catálogo",
      "Prioridad para renovar toda tu tienda y estados de WhatsApp",
      "Creador de Flyers Sin IA ilimitado",
      "Los créditos no vencen · Pago único en pesos ARS",
    ],
  },
];

export const PACK_MAP: Record<PackId, CreditPack> = {
  pack_prueba: CREDIT_PACKS[0],
  pack_emprendedor: CREDIT_PACKS[1],
  pack_comercio: CREDIT_PACKS[2],
};

export function formatArs(amount: number): string {
  const rounded = Math.round(amount);
  return `$${rounded.toLocaleString("es-AR")}`;
}

export function getPricePerPhotoArs(pack: CreditPack): number {
  if (pack.credits <= 0) return 0;
  return Math.round(pack.priceArs / pack.credits);
}
