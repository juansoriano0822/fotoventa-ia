export type StudioStyleId =
  | "mercado_libre"
  | "estudio_minimalista"
  | "gastronomia"
  | "lifestyle_urbano"
  | "sin-fondo";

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
  previewImage: string;
  previewAlt: string;
  isTransparentOutput?: boolean;
  /** Prompt profesional en inglés para fal-ai/flux-pro/kontext */
  kontextPrompt: string;
  /** Prompt de respaldo compatible con fal-ai/bria/product-shot (sin caracteres especiales) */
  scenePrompt: string;
}

export interface DemoSamplePhoto {
  id: "zapatilla" | "mate" | "hamburguesa";
  label: string;
  subtitle: string;
  imageUrl: string;
  fileName: string;
  recommendedStyle: StudioStyleId;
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
    previewImage: "/examples/estilo-mercado-libre.jpg",
    previewAlt: "Zapatilla deportiva sobre fondo blanco puro #FFFFFF con sombra suave",
    kontextPrompt:
      "Commercial e-commerce product photography of the main foreground product isolated and centered on a pure solid #FFFFFF white background, completely remove all background furniture, chairs, walls and clutter, clean crisp edges, soft natural contact shadow directly beneath the product, commercial studio lighting.",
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
    previewImage: "/examples/estilo-minimalista.jpg",
    previewAlt: "Mate artesanal argentino sobre mármol claro con luz de estudio minimalista",
    kontextPrompt:
      "Professional studio product photography placing the main foreground product naturally on a clean light Carrara marble and warm oak wood surface, soft diffused studio lighting, realistic contact shadow and subtle reflection, clean minimalist background, completely remove original background walls and clutter.",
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
    previewImage: "/examples/estilo-gastronomia.jpg",
    previewAlt: "Hamburguesa gourmet con papas sobre mesa rústica cálida con luz apetitosa",
    kontextPrompt:
      "Appetizing commercial food delivery photography placing the main dish naturally on a warm rustic wooden restaurant table, golden warm lighting, shallow depth of field, realistic shadows, completely remove original background.",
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
    previewImage: "/examples/estilo-urbano.jpg",
    previewAlt: "Mochila urbana negra moderna en escena arquitectónica con luz natural",
    kontextPrompt:
      "Modern lifestyle commercial product photography placing the main product naturally on a textured concrete architectural ledge outdoors with soft natural daylight, shallow depth of field, realistic shadows, completely remove original background.",
    scenePrompt:
      "Modern contemporary urban lifestyle scene resting on a sleek textured architectural concrete surface with soft warm sunlight shadows, stylish minimal boutique atmosphere, shallow depth of field background, commercial fashion and tech product photography",
  },
  {
    id: "sin-fondo",
    name: "Sin Fondo (PNG Transparente)",
    shortName: "Sin Fondo PNG",
    badge: "PNG Transparente",
    description:
      "Recorte limpio con fondo transparente real (.PNG) listo para Canva, historias, catálogos o diseños propios.",
    idealFor: "Canva, flyers, historias de Instagram, catálogos y placas personalizadas",
    swatchClass: "bg-checkerboard border-slate-300",
    accentColor: "#10b981",
    previewImage: "/examples/estilo-sin-fondo.jpg",
    previewAlt: "Producto recortado limpio sobre cuadrícula de transparencia PNG",
    isTransparentOutput: true,
    kontextPrompt:
      "Commercial product cutout of the main foreground product isolated on a pure solid #FFFFFF background, completely remove all background furniture, chairs, walls, shadows and clutter, crisp clean edges, evenly lit",
    scenePrompt:
      "Pure solid white background with cleanly isolated foreground product, evenly lit commercial cutout",
  },
];

export const STUDIO_STYLE_MAP: Record<StudioStyleId, StudioStyleConfig> = {
  mercado_libre: STUDIO_STYLES[0],
  estudio_minimalista: STUDIO_STYLES[1],
  gastronomia: STUDIO_STYLES[2],
  lifestyle_urbano: STUDIO_STYLES[3],
  "sin-fondo": STUDIO_STYLES[4],
};

const STYLE_ALIAS_MAP: Record<string, StudioStyleId> = {
  mercado_libre: "mercado_libre",
  mercadolibre: "mercado_libre",
  estudio_minimalista: "estudio_minimalista",
  minimalista: "estudio_minimalista",
  gastronomia: "gastronomia",
  lifestyle_urbano: "lifestyle_urbano",
  urbano: "lifestyle_urbano",
  "sin-fondo": "sin-fondo",
  sin_fondo: "sin-fondo",
};

/**
 * Resuelve IDs canónicos y alias amigables (?estilo=mercadolibre, minimalista, urbano, sin-fondo, etc.).
 */
export function resolveStudioStyleId(raw: unknown): StudioStyleId | null {
  if (typeof raw !== "string") return null;
  const key = raw.trim().toLowerCase();
  return STYLE_ALIAS_MAP[key] || null;
}

export const DEMO_SAMPLE_PHOTOS: DemoSamplePhoto[] = [
  {
    id: "zapatilla",
    label: "Zapatilla",
    subtitle: "Fondo Mercado Libre",
    imageUrl: "/examples/demo-zapatilla.jpg",
    fileName: "ejemplo-zapatilla.jpg",
    recommendedStyle: "mercado_libre",
  },
  {
    id: "mate",
    label: "Mate",
    subtitle: "Estudio Minimalista",
    imageUrl: "/examples/demo-mate.jpg",
    fileName: "ejemplo-mate.jpg",
    recommendedStyle: "estudio_minimalista",
  },
  {
    id: "hamburguesa",
    label: "Hamburguesa",
    subtitle: "Gastronomía",
    imageUrl: "/examples/demo-hamburguesa.jpg",
    fileName: "ejemplo-hamburguesa.jpg",
    recommendedStyle: "gastronomia",
  },
];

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
