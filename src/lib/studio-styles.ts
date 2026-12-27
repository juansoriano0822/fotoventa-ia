export type StudioStyleId =
  | "mercado_libre"
  | "estudio_minimalista"
  | "gastronomia"
  | "lifestyle_urbano";

export type AspectRatioId = "1:1" | "9:16";

export interface StudioStyleConfig {
  id: StudioStyleId;
  name: string;
  shortName: string;
  badge: string;
  description: string;
  idealFor: string;
  swatchClass: string;
  accentColor: string;
  /** Prompt profesional en inglés sin caracteres especiales (compatible con Bria / IC-Light / Flux) */
  scenePrompt: string;
}

export interface AspectRatioConfig {
  id: AspectRatioId;
  label: string;
  subtitle: string;
  width: number;
  height: number;
  briaShotSize: [number, number];
  falImageSize: "square_hd" | "portrait_16_9";
}

export const STUDIO_STYLES: StudioStyleConfig[] = [
  {
    id: "mercado_libre",
    name: "Fondo Blanco Mercado Libre",
    shortName: "Mercado Libre",
    badge: "1200×1200 · #FFFFFF",
    description:
      "Fondo blanco puro #FFFFFF con sombra de contacto suave abajo. Listo para publicar sin rechazos.",
    idealFor: "Catálogo, Mercado Libre, Tiendanube, bazar, electrónica y herramientas",
    swatchClass: "bg-white border-slate-300",
    accentColor: "#f59e0b",
    scenePrompt:
      "Pure seamless white photography studio cyclorama background with soft natural contact shadow beneath the product, clean neutral commercial e-commerce lighting",
  },
  {
    id: "estudio_minimalista",
    name: "Estudio Minimalista",
    shortName: "Estudio",
    badge: "Mármol y madera",
    description:
      "Superficie de mármol claro o madera nórdica con luz suave de estudio fotográfico profesional.",
    idealFor: "Cosmética, mates, accesorios, perfumes, indumentaria y decoración",
    swatchClass: "bg-gradient-to-br from-stone-100 via-amber-50 to-stone-200 border-stone-300",
    accentColor: "#a8a29e",
    scenePrompt:
      "Minimalist luxury product photography studio on a smooth white Carrara marble and light oak wood surface, soft diffused professional softbox studio lighting, gentle natural shadow underneath, clean warm neutral backdrop, commercial editorial photography, sharp focus",
  },
  {
    id: "gastronomia",
    name: "Gastronomía / Delivery",
    shortName: "Gastronomía",
    badge: "Luz apetitosa",
    description:
      "Mesa rústica cálida con iluminación dorada diseñada para tentar en PedidosYa, Rappi y WhatsApp.",
    idealFor: "Hamburguesas, empanadas, tortas, pastelería, cafetería y bebidas",
    swatchClass: "bg-gradient-to-br from-amber-900 via-orange-950 to-stone-900 border-amber-700",
    accentColor: "#ea580c",
    scenePrompt:
      "Warm rustic dark oak wooden dining table in an artisanal gourmet restaurant, appetizing golden directional side lighting, subtle warm bokeh bistro background, natural soft contact shadow under the product, commercial food delivery photography, rich natural colors",
  },
  {
    id: "lifestyle_urbano",
    name: "Lifestyle / Urbano",
    shortName: "Urbano",
    badge: "Instagram & Reels",
    description:
      "Escena moderna con luz natural arquitectónica y textura urbana para destacar en redes sociales.",
    idealFor: "Zapatillas, ropa urbana, mochilas, auriculares, celulares y accesorios",
    swatchClass: "bg-gradient-to-br from-slate-700 via-zinc-600 to-amber-200 border-slate-500",
    accentColor: "#0ea5e9",
    scenePrompt:
      "Modern contemporary urban lifestyle scene resting on a sleek textured architectural concrete surface with soft warm sunlight shadows, stylish minimal boutique atmosphere, shallow depth of field background, commercial fashion and tech product photography",
  },
];

export const STUDIO_STYLE_MAP: Record<StudioStyleId, StudioStyleConfig> = {
  mercado_libre: STUDIO_STYLES[0],
  estudio_minimalista: STUDIO_STYLES[1],
  gastronomia: STUDIO_STYLES[2],
  lifestyle_urbano: STUDIO_STYLES[3],
};

export const ASPECT_RATIOS: AspectRatioConfig[] = [
  {
    id: "1:1",
    label: "Cuadrado 1:1",
    subtitle: "Mercado Libre · Instagram Feed (1200×1200)",
    width: 1200,
    height: 1200,
    briaShotSize: [1000, 1000],
    falImageSize: "square_hd",
  },
  {
    id: "9:16",
    label: "Vertical 9:16",
    subtitle: "Estados WhatsApp · Reels · TikTok (1080×1920)",
    width: 1080,
    height: 1920,
    briaShotSize: [750, 1334],
    falImageSize: "portrait_16_9",
  },
];

export const ASPECT_RATIO_MAP: Record<AspectRatioId, AspectRatioConfig> = {
  "1:1": ASPECT_RATIOS[0],
  "9:16": ASPECT_RATIOS[1],
};
