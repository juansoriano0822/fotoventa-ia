import type { AspectRatioId } from "./studio-styles";

export type FlyerTemplateId =
  | "oferta_roja"
  | "minimalista_premium"
  | "gastronomica_oscura"
  | "liquidacion_2x1";

export interface FlyerTemplateMeta {
  id: FlyerTemplateId;
  name: string;
  subtitle: string;
  swatchBg: string;
  swatchAccent: string;
  defaultPromo: string;
}

export const FLYER_TEMPLATES: FlyerTemplateMeta[] = [
  {
    id: "oferta_roja",
    name: "Oferta Roja / Amarilla",
    subtitle: "Almacén · Kiosco · Bazar",
    swatchBg: "bg-red-600",
    swatchAccent: "bg-yellow-400",
    defaultPromo: "¡OFERTA HOY!",
  },
  {
    id: "minimalista_premium",
    name: "Minimalista Premium",
    subtitle: "Ropa · Estética · Deco",
    swatchBg: "bg-stone-100 border border-stone-300",
    swatchAccent: "bg-stone-900",
    defaultPromo: "NUEVO",
  },
  {
    id: "gastronomica_oscura",
    name: "Gastronómica Oscura",
    subtitle: "Delivery · Burgers · Café",
    swatchBg: "bg-stone-950",
    swatchAccent: "bg-orange-500",
    defaultPromo: "ENVÍO GRATIS",
  },
  {
    id: "liquidacion_2x1",
    name: "Liquidación / 2x1",
    subtitle: "Promo Flash · Indumentaria",
    swatchBg: "bg-indigo-950",
    swatchAccent: "bg-pink-500",
    defaultPromo: "2x1",
  },
];

export const PROMO_TAG_PRESETS = [
  "Envío Gratis",
  "2x1",
  "Cuotas sin interés",
  "Nuevo",
  "¡Oferta Hoy!",
  "Últimos días",
];

export interface FlyerConfig {
  template: FlyerTemplateId;
  aspectRatio: AspectRatioId;
  title: string;
  subtitle: string;
  price: string;
  oldPrice: string;
  promoTag: string;
  whatsapp: string;
  instagram: string;
  imageFit: "contain" | "cover";
  isTransparentPng?: boolean;
  imageZoom: number; // 1.0 a 2.2 (0.75 a 2.0 en PNG transparente)
  imageOffsetX: number; // -100 a 100
  imageOffsetY: number; // -100 a 100
}

export function getFlyerCanvasDimensions(aspectRatio: AspectRatioId): {
  width: number;
  height: number;
} {
  return aspectRatio === "9:16"
    ? { width: 1080, height: 1920 }
    : { width: 1080, height: 1080 };
}

/**
 * Formatea un precio ingresado por el comerciante al estilo argentino ($ 12.900).
 * Si el usuario ya escribió texto libre (ej. "2x $5.000"), lo respeta limpiamente.
 */
export function formatFlyerPrice(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  const digitsOnly = trimmed.replace(/[$\s.]/g, "");
  if (/^\d+$/.test(digitsOnly)) {
    const num = Number(digitsOnly);
    if (Number.isFinite(num)) {
      return `$ ${num.toLocaleString("es-AR")}`;
    }
  }
  return trimmed.startsWith("$") ? trimmed : `$ ${trimmed}`;
}

/**
 * Normaliza un número de WhatsApp argentino al formato oficial de enlace clicable wa.me.
 * Ejemplos: "11 5555-4444" -> "https://wa.me/5491155554444", "0351 15 612-3456" -> "https://wa.me/5493516123456".
 */
export function buildWhatsAppMeUrl(rawPhone: string): string | null {
  let digits = (rawPhone || "").replace(/\D/g, "");
  if (digits.length < 8) return null;

  // Quitar prefijo internacional 00 o prefijo interurbano argentino 0
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  // Ya incluye código de país Argentina con 9 móvil
  if (digits.startsWith("549") && digits.length >= 12 && digits.length <= 13) {
    return `https://wa.me/${digits}`;
  }

  // Incluye 54 sin el 9 móvil (ej. 541155554444 -> 5491155554444)
  if (digits.startsWith("54") && !digits.startsWith("549") && digits.length === 12) {
    return `https://wa.me/549${digits.slice(2)}`;
  }

  // Formato local argentino con "15" tras el código de área (12 dígitos -> 10 dígitos)
  if (digits.length === 12) {
    if (digits.startsWith("1115")) {
      digits = `11${digits.slice(4)}`;
    } else if (digits.slice(3, 5) === "15") {
      digits = `${digits.slice(0, 3)}${digits.slice(5)}`;
    } else if (digits.slice(4, 6) === "15") {
      digits = `${digits.slice(0, 4)}${digits.slice(6)}`;
    }
  }

  // Celular argentino de 10 dígitos (ej. 1155554444 o 3516123456)
  if (digits.length === 10) {
    return `https://wa.me/549${digits}`;
  }

  return `https://wa.me/${digits}`;
}

/**
 * Arma el texto comercial sugerido para compartir junto al flyer por WhatsApp,
 * incluyendo título, precio en pesos y enlace clicable wa.me del comercio.
 */
export function buildFlyerShareText(
  config: Pick<
    FlyerConfig,
    "title" | "subtitle" | "price" | "oldPrice" | "promoTag" | "whatsapp" | "instagram"
  >
): string {
  const lines: string[] = [];
  const promo = config.promoTag.trim();
  const title = config.title.trim() || "Oferta destacada";
  const subtitle = config.subtitle.trim();
  const formattedPrice = formatFlyerPrice(config.price);
  const formattedOldPrice = formatFlyerPrice(config.oldPrice);
  const waUrl = buildWhatsAppMeUrl(config.whatsapp);
  const igRaw = config.instagram.trim();
  const ig = igRaw ? (igRaw.startsWith("@") ? igRaw : `@${igRaw}`) : "";

  if (promo) {
    lines.push(`🔥 *${promo.toUpperCase()}*`);
  }
  lines.push(`*${title}*`);
  if (subtitle) {
    lines.push(subtitle);
  }
  if (formattedPrice) {
    lines.push(
      formattedOldPrice
        ? `💰 Precio: *${formattedPrice}* (Antes ${formattedOldPrice})`
        : `💰 Precio: *${formattedPrice}*`
    );
  }

  const contactLines: string[] = [];
  if (waUrl) {
    contactLines.push(`📲 Pedidos y consultas por WhatsApp: ${waUrl}`);
  } else if (config.whatsapp.trim()) {
    contactLines.push(`📲 WhatsApp: ${config.whatsapp.trim()}`);
  }
  if (ig) {
    contactLines.push(`📸 Instagram: ${ig}`);
  }

  if (contactLines.length > 0) {
    lines.push("", ...contactLines);
  }

  return lines.join("\n");
}

export interface ProductDrawRect {
  dx: number;
  dy: number;
  drawW: number;
  drawH: number;
}

/**
 * Calcula posición y escala de la foto dentro del marco del flyer.
 * - Para fotos normales (opacas, incluyendo verticales 9:16): SIEMPRE dibuja en modo `cover`
 *   cubriendo el 100% del recuadro sin dejar franjas blancas vacías (con sangrado de 2px anti-aliasing).
 * - Para recortes PNG transparentes (`sin-fondo`): mantiene proporción exacta dentro de la tarjeta
 *   sin deformar ni cortar el producto sobre el fondo limpio del flyer.
 */
export function computeProductPhotoDrawRect(params: {
  imgWidth: number;
  imgHeight: number;
  box: { x: number; y: number; w: number; h: number };
  imageFit?: "contain" | "cover";
  isTransparentPng?: boolean;
  imageZoom: number;
  imageOffsetX: number;
  imageOffsetY: number;
}): ProductDrawRect {
  const {
    imgWidth: iw,
    imgHeight: ih,
    box,
    isTransparentPng = false,
    imageZoom,
    imageOffsetX,
    imageOffsetY,
  } = params;

  if (isTransparentPng) {
    const baseScale = Math.min((box.w * 0.88) / iw, (box.h * 0.88) / ih);
    const zoom = Math.max(0.7, Math.min(2.0, imageZoom || 1));
    const drawW = iw * baseScale * zoom;
    const drawH = ih * baseScale * zoom;
    return {
      dx: box.x + (box.w - drawW) / 2 + (imageOffsetX || 0) * 2.4,
      dy: box.y + (box.h - drawH) / 2 + (imageOffsetY || 0) * 2.4,
      drawW,
      drawH,
    };
  }

  // Modo cover obligatorio para fotos opacas: cubre 100% del recuadro (+2px sangrado) sin franjas blancas
  const bleedW = box.w + 2;
  const bleedH = box.h + 2;
  const baseScale = Math.max(bleedW / iw, bleedH / ih);
  const zoom = Math.max(1, Math.min(2.2, imageZoom || 1));
  const drawW = iw * baseScale * zoom;
  const drawH = ih * baseScale * zoom;

  const clampedOffX = Math.max(-100, Math.min(100, imageOffsetX || 0));
  const clampedOffY = Math.max(-100, Math.min(100, imageOffsetY || 0));
  const maxPanX = Math.max(0, (drawW - box.w) / 2);
  const maxPanY = Math.max(0, (drawH - box.h) / 2);

  return {
    dx: box.x + (box.w - drawW) / 2 + (clampedOffX / 100) * maxPanX,
    dy: box.y + (box.h - drawH) / 2 + (clampedOffY / 100) * maxPanY,
    drawW,
    drawH,
  };
}

export function createSampleProductDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
    <defs>
      <radialGradient id="bg" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="#f1f5f9"/>
      </radialGradient>
      <linearGradient id="cup" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#78350f"/>
        <stop offset="55%" stop-color="#451a03"/>
        <stop offset="100%" stop-color="#290f02"/>
      </linearGradient>
      <linearGradient id="rim" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#cbd5e1"/>
        <stop offset="45%" stop-color="#f8fafc"/>
        <stop offset="100%" stop-color="#94a3b8"/>
      </linearGradient>
    </defs>
    <rect width="800" height="800" fill="url(#bg)"/>
    <ellipse cx="400" cy="665" rx="185" ry="28" fill="#0f172a" fill-opacity="0.14"/>
    <!-- Bombilla metálica -->
    <path d="M445 315 L560 135 L580 148 L465 328 Z" fill="url(#rim)"/>
    <ellipse cx="574" cy="138" rx="18" ry="10" transform="rotate(32 574 138)" fill="#e2e8f0"/>
    <!-- Mate imperial artesanal -->
    <path d="M235 325 C220 490 275 635 400 650 C525 635 580 490 565 325 Z" fill="url(#cup)"/>
    <!-- Virola de acero cincelada -->
    <path d="M230 305 Q400 355 570 305 L566 362 Q400 412 234 362 Z" fill="url(#rim)"/>
    <ellipse cx="400" cy="308" rx="170" ry="38" fill="#1e293b"/>
    <ellipse cx="400" cy="308" rx="146" ry="26" fill="#4d7c0f"/>
    <!-- Base / patitas -->
    <path d="M295 628 L278 665 L322 652 Z" fill="#94a3b8"/>
    <path d="M505 628 L522 665 L478 652 Z" fill="#94a3b8"/>
    <path d="M384 645 L400 672 L416 645 Z" fill="#cbd5e1"/>
    <!-- Brillo -->
    <path d="M278 405 C272 480 294 548 332 588" stroke="#ffffff" stroke-opacity="0.16" stroke-width="14" stroke-linecap="round" fill="none"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(" ");
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed === rest ? rest : `${trimmed}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

function drawProductPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  box: { x: number; y: number; w: number; h: number; r: number },
  config: FlyerConfig,
  frameBg: string,
  frameStroke: string,
  shadowColor: string
) {
  ctx.save();
  ctx.shadowColor = shadowColor;
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, box.x, box.y, box.w, box.h, box.r);
  ctx.fillStyle = frameBg;
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, box.x, box.y, box.w, box.h, box.r);
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const { dx, dy, drawW, drawH } = computeProductPhotoDrawRect({
      imgWidth: img.naturalWidth,
      imgHeight: img.naturalHeight,
      box,
      imageFit: config.imageFit,
      isTransparentPng: Boolean(config.isTransparentPng),
      imageZoom: config.imageZoom,
      imageOffsetX: config.imageOffsetX,
      imageOffsetY: config.imageOffsetY,
    });
    ctx.drawImage(img, dx, dy, drawW, drawH);
  } else {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 32px 'Inter', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Subí la foto de tu producto", box.x + box.w / 2, box.y + box.h / 2);
  }

  ctx.restore();

  if (frameStroke) {
    ctx.save();
    drawRoundedRect(ctx, box.x, box.y, box.w, box.h, box.r);
    ctx.strokeStyle = frameStroke;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawWhatsAppIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
  ctx.fill();
  // Colita inferior izquierda del globo
  ctx.beginPath();
  ctx.moveTo(-size * 0.35, size * 0.25);
  ctx.lineTo(-size * 0.5, size * 0.5);
  ctx.lineTo(-size * 0.12, size * 0.42);
  ctx.closePath();
  ctx.fill();
  // Teléfono blanco interno
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2.5, size * 0.11);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, Math.PI * 0.15, Math.PI * 0.85, false);
  ctx.stroke();
  ctx.restore();
}

function drawInstagramIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  drawRoundedRect(ctx, 0, 0, size, size, size * 0.28);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(size * 0.76, size * 0.25, size * 0.065, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawContactBar(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: FlyerConfig,
  palette: {
    barBg: string;
    textColor: string;
    waColor: string;
    igColor: string;
    borderTop?: string;
  }
) {
  const barH = height > 1200 ? 124 : 96;
  const barY = height - barH;

  ctx.save();
  ctx.fillStyle = palette.barBg;
  ctx.fillRect(0, barY, width, barH);
  if (palette.borderTop) {
    ctx.fillStyle = palette.borderTop;
    ctx.fillRect(0, barY, width, 3);
  }

  const wa = config.whatsapp.trim();
  const igRaw = config.instagram.trim();
  const ig = igRaw ? (igRaw.startsWith("@") ? igRaw : `@${igRaw}`) : "";

  const cy = barY + barH / 2;
  const fontSize = height > 1200 ? 34 : 30;
  ctx.font = `700 ${fontSize}px 'Inter', system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.textColor;

  if (wa && ig) {
    // Dos columnas balanceadas
    const leftX = 68;
    drawWhatsAppIcon(ctx, leftX + 20, cy, 40, palette.waColor);
    ctx.textAlign = "left";
    ctx.fillText(wa, leftX + 54, cy + 1, width / 2 - 110);

    const igWidth = Math.min(ctx.measureText(ig).width, width / 2 - 120);
    const rightTextX = width - 68;
    ctx.textAlign = "right";
    ctx.fillText(ig, rightTextX, cy + 1, width / 2 - 120);
    drawInstagramIcon(ctx, rightTextX - igWidth - 34, cy, 36, palette.igColor);
  } else if (wa) {
    const textW = Math.min(ctx.measureText(wa).width, width - 200);
    const startX = (width - (textW + 56)) / 2;
    drawWhatsAppIcon(ctx, startX + 20, cy, 42, palette.waColor);
    ctx.textAlign = "left";
    ctx.fillText(wa, startX + 56, cy + 1, width - 180);
  } else if (ig) {
    const textW = Math.min(ctx.measureText(ig).width, width - 200);
    const startX = (width - (textW + 54)) / 2;
    drawInstagramIcon(ctx, startX + 18, cy, 38, palette.igColor);
    ctx.textAlign = "left";
    ctx.fillText(ig, startX + 52, cy + 1, width - 180);
  } else {
    ctx.textAlign = "center";
    ctx.globalAlpha = 0.65;
    ctx.font = `600 26px 'Inter', system-ui, sans-serif`;
    ctx.fillText("Agregá tu WhatsApp o @instagram abajo", width / 2, cy);
  }

  ctx.restore();
}

/**
 * Renderiza el flyer completo en alta resolución (1080×1080 o 1080×1920)
 * 100% del lado del cliente con HTML5 Canvas (costo $0 de API).
 */
export function renderFlyerToCanvas(
  canvas: HTMLCanvasElement,
  config: FlyerConfig,
  productImage: HTMLImageElement | null
): void {
  const { width, height } = getFlyerCanvasDimensions(config.aspectRatio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isVertical = config.aspectRatio === "9:16";
  const formattedPrice = formatFlyerPrice(config.price);
  const formattedOldPrice = formatFlyerPrice(config.oldPrice);
  const promoText = config.promoTag.trim().toUpperCase();
  const titleText = config.title.trim() || "Tu Producto Destacado";
  const subtitleText = config.subtitle.trim();

  ctx.clearRect(0, 0, width, height);

  // ============================================================================
  // 1. PLANTILLA: OFERTA ROJA / AMARILLA (Almacén / Kiosco / Bazar)
  // ============================================================================
  if (config.template === "oferta_roja") {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, "#ef4444");
    bgGrad.addColorStop(0.5, "#dc2626");
    bgGrad.addColorStop(1, "#991b1b");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Rayos sutiles de oferta desde el centro del producto
    ctx.save();
    ctx.translate(width / 2, isVertical ? 700 : 420);
    ctx.fillStyle = "rgba(254, 240, 138, 0.09)";
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-42, -1200);
      ctx.lineTo(42, -1200);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Franja superior amarilla de impacto
    const topBannerH = isVertical ? 124 : 92;
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 0, width, topBannerH);
    ctx.fillStyle = "#7f1d1d";
    ctx.font = `900 ${isVertical ? 48 : 38}px 'Inter', system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      promoText ? `★  ${promoText}  ★` : "★  SUPER OFERTA  ★",
      width / 2,
      topBannerH / 2 + 2,
      width - 80
    );

    // Caja de foto del producto
    const photoBox = isVertical
      ? { x: 80, y: 175, w: width - 160, h: 860, r: 40 }
      : { x: 96, y: 122, w: width - 192, h: 500, r: 34 };

    drawProductPhoto(
      ctx,
      productImage,
      photoBox,
      config,
      "#ffffff",
      "#facc15",
      "rgba(0,0,0,0.32)"
    );

    // Sello promocional inclinado sobre la esquina de la foto
    if (promoText) {
      ctx.save();
      ctx.translate(photoBox.x + photoBox.w - 30, photoBox.y + 42);
      ctx.rotate(0.08);
      ctx.font = `900 ${isVertical ? 34 : 28}px 'Inter', system-ui, sans-serif`;
      const pillW = Math.min(430, Math.max(210, ctx.measureText(promoText).width + 64));
      const pillH = isVertical ? 76 : 64;
      ctx.shadowColor = "rgba(0,0,0,0.3)";
      ctx.shadowBlur = 18;
      drawRoundedRect(ctx, -pillW, -pillH / 2, pillW, pillH, 18);
      ctx.fillStyle = "#111827";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#facc15";
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(promoText, -pillW / 2, 2, pillW - 28);
      ctx.restore();
    }

    // Título y subtítulo
    const textStartY = photoBox.y + photoBox.h + (isVertical ? 66 : 46);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const titleSize = isVertical ? 64 : 50;
    ctx.font = `900 ${titleSize}px 'Inter', system-ui, sans-serif`;
    const titleLines = wrapTextLines(ctx, titleText, width - 110, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, textStartY + idx * (titleSize + 8));
    });

    let cursorY = textStartY + titleLines.length * (titleSize + 8) + 8;
    if (subtitleText) {
      ctx.fillStyle = "#fef08a";
      ctx.font = `600 ${isVertical ? 34 : 26}px 'Inter', system-ui, sans-serif`;
      ctx.fillText(subtitleText, width / 2, cursorY, width - 120);
      cursorY += isVertical ? 54 : 38;
    }

    // Placa gigante de precio en pesos ARS
    if (formattedPrice) {
      const priceBoxW = Math.min(width - 120, isVertical ? 820 : 660);
      const priceBoxH = isVertical ? 235 : 158;
      const priceBoxX = (width - priceBoxW) / 2;
      const maxPriceY = height - (isVertical ? 156 : 112) - priceBoxH;
      const priceBoxY = Math.min(maxPriceY, cursorY + (isVertical ? 28 : 14));

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.34)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
      drawRoundedRect(ctx, priceBoxX, priceBoxY, priceBoxW, priceBoxH, 28);
      ctx.fillStyle = "#facc15";
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.restore();

      if (formattedOldPrice) {
        ctx.save();
        ctx.fillStyle = "#991b1b";
        ctx.font = `700 ${isVertical ? 36 : 26}px 'Inter', system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const oldLabel = `ANTES ${formattedOldPrice}`;
        const oldY = priceBoxY + (isVertical ? 46 : 32);
        ctx.fillText(oldLabel, width / 2, oldY);
        const oldW = ctx.measureText(oldLabel).width;
        ctx.strokeStyle = "#991b1b";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(width / 2 - oldW / 2 - 6, oldY);
        ctx.lineTo(width / 2 + oldW / 2 + 6, oldY);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#111827";
      const priceFont = isVertical ? (formattedOldPrice ? 116 : 132) : formattedOldPrice ? 84 : 96;
      ctx.font = `900 ${priceFont}px 'Inter', system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const priceCenterY = formattedOldPrice
        ? priceBoxY + priceBoxH * 0.64
        : priceBoxY + priceBoxH * 0.52;
      ctx.fillText(formattedPrice, width / 2, priceCenterY, priceBoxW - 60);
    }

    drawContactBar(ctx, width, height, config, {
      barBg: "#450a0a",
      textColor: "#ffffff",
      waColor: "#22c55e",
      igColor: "#facc15",
      borderTop: "#facc15",
    });
    return;
  }

  // ============================================================================
  // 2. PLANTILLA: MINIMALISTA PREMIUM (Ropa / Estética / Deco)
  // ============================================================================
  if (config.template === "minimalista_premium") {
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, "#faf8f5");
    bgGrad.addColorStop(1, "#efe9df");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Marco fino editorial
    const inset = 32;
    ctx.strokeStyle = "#d6cec2";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2 - (isVertical ? 124 : 96));

    // Etiqueta superior minimalista
    if (promoText) {
      ctx.save();
      ctx.font = `700 ${isVertical ? 26 : 22}px 'Inter', system-ui, sans-serif`;
      const tagW = Math.min(540, Math.max(200, ctx.measureText(promoText).width + 72));
      const tagH = isVertical ? 58 : 48;
      const tagX = (width - tagW) / 2;
      const tagY = isVertical ? 76 : 56;
      drawRoundedRect(ctx, tagX, tagY, tagW, tagH, 999);
      ctx.fillStyle = "#18181b";
      ctx.fill();
      ctx.fillStyle = "#faf8f5";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(promoText, width / 2, tagY + tagH / 2 + 1, tagW - 36);
      ctx.restore();
    }

    // Caja de foto limpia
    const photoBox = isVertical
      ? { x: 96, y: 178, w: width - 192, h: 900, r: 28 }
      : { x: 120, y: 126, w: width - 240, h: 525, r: 24 };

    drawProductPhoto(
      ctx,
      productImage,
      photoBox,
      config,
      "#ffffff",
      "#e7e0d6",
      "rgba(24, 24, 27, 0.10)"
    );

    // Línea decorativa dorada/terracota
    const dividerY = photoBox.y + photoBox.h + (isVertical ? 54 : 36);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(width / 2 - 42, dividerY, 84, 4);

    // Título editorial
    const titleY = dividerY + (isVertical ? 34 : 24);
    ctx.fillStyle = "#18181b";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const titleSize = isVertical ? 58 : 46;
    ctx.font = `700 ${titleSize}px 'Inter', system-ui, sans-serif`;
    const titleLines = wrapTextLines(ctx, titleText, width - 140, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, titleY + idx * (titleSize + 10));
    });

    let cursorY = titleY + titleLines.length * (titleSize + 10) + 10;
    if (subtitleText) {
      ctx.fillStyle = "#57534e";
      ctx.font = `500 ${isVertical ? 32 : 24}px 'Inter', system-ui, sans-serif`;
      ctx.fillText(subtitleText, width / 2, cursorY, width - 160);
      cursorY += isVertical ? 54 : 38;
    }

    // Precio refinado
    if (formattedPrice) {
      const priceY = Math.min(
        height - (isVertical ? 280 : 185),
        cursorY + (isVertical ? 36 : 16)
      );
      if (formattedOldPrice) {
        ctx.save();
        ctx.fillStyle = "#78716c";
        ctx.font = `500 ${isVertical ? 34 : 24}px 'Inter', system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(formattedOldPrice, width / 2, priceY);
        const w = ctx.measureText(formattedOldPrice).width;
        ctx.strokeStyle = "#78716c";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(width / 2 - w / 2 - 4, priceY + (isVertical ? 18 : 13));
        ctx.lineTo(width / 2 + w / 2 + 4, priceY + (isVertical ? 18 : 13));
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#18181b";
      const priceFont = isVertical ? 112 : 84;
      ctx.font = `800 ${priceFont}px 'Inter', system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(
        formattedPrice,
        width / 2,
        formattedOldPrice ? priceY + (isVertical ? 48 : 34) : priceY,
        width - 140
      );
    }

    drawContactBar(ctx, width, height, config, {
      barBg: "#18181b",
      textColor: "#faf8f5",
      waColor: "#22c55e",
      igColor: "#e7d7c1",
    });
    return;
  }

  // ============================================================================
  // 3. PLANTILLA: GASTRONÓMICA OSCURA (Delivery / Burgers / Café / Tortas)
  // ============================================================================
  if (config.template === "gastronomica_oscura") {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, "#1c1917");
    bgGrad.addColorStop(0.5, "#0c0a09");
    bgGrad.addColorStop(1, "#18120e");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Aura cálida apetitosa detrás de la foto
    const glow = ctx.createRadialGradient(
      width / 2,
      isVertical ? 640 : 390,
      40,
      width / 2,
      isVertical ? 640 : 390,
      540
    );
    glow.addColorStop(0, "rgba(249, 115, 22, 0.34)");
    glow.addColorStop(0.55, "rgba(234, 88, 12, 0.10)");
    glow.addColorStop(1, "rgba(12, 10, 9, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Header de marca gastro / badge
    const topY = isVertical ? 74 : 46;
    if (promoText) {
      ctx.save();
      ctx.font = `900 ${isVertical ? 32 : 26}px 'Inter', system-ui, sans-serif`;
      const pillW = Math.min(560, Math.max(240, ctx.measureText(promoText).width + 76));
      const pillH = isVertical ? 68 : 56;
      const pillX = (width - pillW) / 2;
      const pillGrad = ctx.createLinearGradient(pillX, topY, pillX + pillW, topY);
      pillGrad.addColorStop(0, "#f97316");
      pillGrad.addColorStop(1, "#f59e0b");
      drawRoundedRect(ctx, pillX, topY, pillW, pillH, 999);
      ctx.fillStyle = pillGrad;
      ctx.fill();
      ctx.fillStyle = "#1c1917";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(promoText, width / 2, topY + pillH / 2 + 1, pillW - 36);
      ctx.restore();
    }

    // Foto de comida protagonista
    const photoBox = isVertical
      ? { x: 76, y: 184, w: width - 152, h: 880, r: 42 }
      : { x: 96, y: 124, w: width - 192, h: 510, r: 34 };

    drawProductPhoto(
      ctx,
      productImage,
      photoBox,
      config,
      "#292524",
      "rgba(245, 158, 11, 0.55)",
      "rgba(0,0,0,0.65)"
    );

    // Título apetitoso
    const titleY = photoBox.y + photoBox.h + (isVertical ? 64 : 42);
    ctx.fillStyle = "#fffbeb";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const titleSize = isVertical ? 64 : 48;
    ctx.font = `900 ${titleSize}px 'Inter', system-ui, sans-serif`;
    const titleLines = wrapTextLines(ctx, titleText, width - 110, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, titleY + idx * (titleSize + 10));
    });

    let cursorY = titleY + titleLines.length * (titleSize + 10) + 10;
    if (subtitleText) {
      ctx.fillStyle = "#fdba74";
      ctx.font = `600 ${isVertical ? 34 : 26}px 'Inter', system-ui, sans-serif`;
      ctx.fillText(subtitleText, width / 2, cursorY, width - 120);
      cursorY += isVertical ? 56 : 40;
    }

    // Bloque de precio ámbar fuego
    if (formattedPrice) {
      const boxW = Math.min(width - 140, isVertical ? 760 : 600);
      const boxH = isVertical ? 210 : 146;
      const boxX = (width - boxW) / 2;
      const maxBoxY = height - (isVertical ? 156 : 112) - boxH;
      const boxY = Math.min(maxBoxY, cursorY + (isVertical ? 28 : 14));

      ctx.save();
      const pGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
      pGrad.addColorStop(0, "#ea580c");
      pGrad.addColorStop(1, "#f59e0b");
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28);
      ctx.fillStyle = pGrad;
      ctx.fill();
      ctx.restore();

      if (formattedOldPrice) {
        ctx.save();
        ctx.fillStyle = "#fffbeb";
        ctx.globalAlpha = 0.85;
        ctx.font = `700 ${isVertical ? 32 : 24}px 'Inter', system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const oldY = boxY + (isVertical ? 40 : 28);
        ctx.fillText(formattedOldPrice, width / 2, oldY);
        const w = ctx.measureText(formattedOldPrice).width;
        ctx.strokeStyle = "#fffbeb";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(width / 2 - w / 2 - 5, oldY);
        ctx.lineTo(width / 2 + w / 2 + 5, oldY);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#ffffff";
      const priceFont = isVertical ? (formattedOldPrice ? 112 : 128) : formattedOldPrice ? 80 : 92;
      ctx.font = `900 ${priceFont}px 'Inter', system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        formattedPrice,
        width / 2,
        formattedOldPrice ? boxY + boxH * 0.64 : boxY + boxH * 0.52,
        boxW - 56
      );
    }

    drawContactBar(ctx, width, height, config, {
      barBg: "#090807",
      textColor: "#fef3c7",
      waColor: "#22c55e",
      igColor: "#fb923c",
      borderTop: "rgba(245, 158, 11, 0.35)",
    });
    return;
  }

  // ============================================================================
  // 4. PLANTILLA: LIQUIDACIÓN / 2x1 (Promo Flash / Urbana)
  // ============================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#312e81");
  bgGrad.addColorStop(0.45, "#1e1b4b");
  bgGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Bloques geométricos vibrantes
  ctx.save();
  ctx.fillStyle = "rgba(236, 72, 153, 0.22)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.65, 0);
  ctx.lineTo(0, height * 0.32);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(250, 204, 21, 0.14)";
  ctx.beginPath();
  ctx.moveTo(width, height * 0.48);
  ctx.lineTo(width, height);
  ctx.lineTo(width * 0.35, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Cinta diagonal superior izquierda
  ctx.save();
  ctx.translate(155, 155);
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = "#ec4899";
  ctx.fillRect(-260, -42, 520, 84);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 32px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LIQUIDACIÓN", 0, 2);
  ctx.restore();

  // Foto de producto protagonista
  const photoBox = isVertical
    ? { x: 84, y: 185, w: width - 168, h: 870, r: 38 }
    : { x: 108, y: 120, w: width - 216, h: 510, r: 32 };

  drawProductPhoto(
    ctx,
    productImage,
    photoBox,
    config,
    "#ffffff",
    "#ec4899",
    "rgba(0,0,0,0.45)"
  );

  // Sello circular/pastilla promo vibrante
  if (promoText) {
    ctx.save();
    ctx.translate(photoBox.x + photoBox.w - 20, photoBox.y + 32);
    ctx.rotate(0.07);
    ctx.font = `900 ${isVertical ? 38 : 32}px 'Inter', system-ui, sans-serif`;
    const pillW = Math.min(440, Math.max(190, ctx.measureText(promoText).width + 72));
    const pillH = isVertical ? 84 : 72;
    drawRoundedRect(ctx, -pillW, -pillH / 2, pillW, pillH, 20);
    ctx.fillStyle = "#fde047";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ec4899";
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(promoText, -pillW / 2, 2, pillW - 30);
    ctx.restore();
  }

  // Título + subtítulo
  const titleY = photoBox.y + photoBox.h + (isVertical ? 60 : 42);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const titleSize = isVertical ? 62 : 48;
  ctx.font = `900 ${titleSize}px 'Inter', system-ui, sans-serif`;
  const titleLines = wrapTextLines(ctx, titleText, width - 110, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, titleY + idx * (titleSize + 8));
  });

  let cursorY = titleY + titleLines.length * (titleSize + 8) + 8;
  if (subtitleText) {
    ctx.fillStyle = "#f9a8d4";
    ctx.font = `600 ${isVertical ? 34 : 26}px 'Inter', system-ui, sans-serif`;
    ctx.fillText(subtitleText, width / 2, cursorY, width - 120);
    cursorY += isVertical ? 54 : 38;
  }

  // Precio eléctrico
  if (formattedPrice) {
    const boxW = Math.min(width - 130, isVertical ? 800 : 640);
    const boxH = isVertical ? 225 : 152;
    const boxX = (width - boxW) / 2;
    const maxBoxY = height - (isVertical ? 156 : 112) - boxH;
    const boxY = Math.min(maxBoxY, cursorY + (isVertical ? 28 : 14));

    ctx.save();
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28);
    ctx.fillStyle = "#ec4899";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#fde047";
    ctx.stroke();
    ctx.restore();

    if (formattedOldPrice) {
      ctx.save();
      ctx.fillStyle = "#fce7f3";
      ctx.font = `700 ${isVertical ? 34 : 25}px 'Inter', system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const oldY = boxY + (isVertical ? 44 : 30);
      ctx.fillText(`ANTES ${formattedOldPrice}`, width / 2, oldY);
      const w = ctx.measureText(`ANTES ${formattedOldPrice}`).width;
      ctx.strokeStyle = "#fce7f3";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(width / 2 - w / 2 - 5, oldY);
      ctx.lineTo(width / 2 + w / 2 + 5, oldY);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = "#fde047";
    const priceFont = isVertical ? (formattedOldPrice ? 114 : 130) : formattedOldPrice ? 82 : 94;
    ctx.font = `900 ${priceFont}px 'Inter', system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      formattedPrice,
      width / 2,
      formattedOldPrice ? boxY + boxH * 0.64 : boxY + boxH * 0.52,
      boxW - 56
    );
  }

  drawContactBar(ctx, width, height, config, {
    barBg: "#090d1f",
    textColor: "#ffffff",
    waColor: "#22c55e",
    igColor: "#f472b6",
    borderTop: "#ec4899",
  });
}
