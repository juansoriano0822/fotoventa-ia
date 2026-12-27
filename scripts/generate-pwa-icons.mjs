import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const iconsDir = path.join(root, "public", "icons");
fs.mkdirSync(iconsDir, { recursive: true });

function buildBrandSvg(size, maskable = false) {
  const pad = maskable ? Math.round(size * 0.14) : 0;
  const inner = size - pad * 2;
  const rx = maskable ? 0 : Math.round(size * 0.22);
  const cx = size / 2;
  const cy = size / 2;
  const camW = inner * 0.62;
  const camH = inner * 0.44;
  const camX = cx - camW / 2;
  const camY = cy - camH / 2 + inner * 0.04;
  const lensR = inner * 0.145;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fb923c" />
        <stop offset="50%" stop-color="#ea580c" />
        <stop offset="100%" stop-color="#c2410c" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="${size}" height="${size}" rx="${rx}" fill="url(#g)" />
    <!-- Cuerpo cámara estudio -->
    <rect x="${camX}" y="${camY}" width="${camW}" height="${camH}" rx="${inner * 0.09}" fill="#ffffff" />
    <!-- Visor superior -->
    <path d="M ${cx - camW * 0.24} ${camY + 2} L ${cx - camW * 0.15} ${camY - inner * 0.09} L ${cx + camW * 0.15} ${camY - inner * 0.09} L ${cx + camW * 0.24} ${camY + 2} Z" fill="#ffffff" />
    <!-- Lente principal -->
    <circle cx="${cx}" cy="${camY + camH * 0.52}" r="${lensR}" fill="#0f172a" />
    <circle cx="${cx}" cy="${camY + camH * 0.52}" r="${lensR * 0.58}" fill="#f97316" />
    <circle cx="${cx - lensR * 0.22}" cy="${camY + camH * 0.52 - lensR * 0.22}" r="${lensR * 0.18}" fill="#ffffff" opacity="0.85" />
    <!-- Destello IA -->
    <path d="M ${camX + camW * 0.88} ${camY - inner * 0.14}
             L ${camX + camW * 0.92} ${camY - inner * 0.04}
             L ${camX + camW * 1.02} ${camY}
             L ${camX + camW * 0.92} ${camY + inner * 0.04}
             L ${camX + camW * 0.88} ${camY + inner * 0.14}
             L ${camX + camW * 0.84} ${camY + inner * 0.04}
             L ${camX + camW * 0.74} ${camY}
             L ${camX + camW * 0.84} ${camY - inner * 0.04} Z"
          fill="#fef08a" />
  </svg>`;
}

const targets = [
  { file: path.join(iconsDir, "icon-192.png"), size: 192, maskable: false },
  { file: path.join(iconsDir, "icon-512.png"), size: 512, maskable: false },
  { file: path.join(iconsDir, "icon-maskable-512.png"), size: 512, maskable: true },
  { file: path.join(root, "src", "app", "icon.png"), size: 512, maskable: false },
  { file: path.join(root, "src", "app", "apple-icon.png"), size: 180, maskable: false },
];

for (const t of targets) {
  fs.mkdirSync(path.dirname(t.file), { recursive: true });
  const svg = Buffer.from(buildBrandSvg(t.size, t.maskable));
  await sharp(svg).png().toFile(t.file);
  console.log("Generated:", path.relative(root, t.file));
}
