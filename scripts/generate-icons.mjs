// Rasterizes the PnL Trak mark into the metadata icons that browsers/OSes can't
// take as SVG: favicon.ico, the Apple touch icon, and the PWA manifest icons.
// The glyph + colors mirror src/lib/brand.ts and src/app/icon.svg — keep in sync.
// Run: node scripts/generate-icons.mjs
import sharp from "sharp";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const GREEN = "#35d15a"; // BRAND.greenDark
const TILE = "#101114"; // BRAND.tileDark
const GLYPH =
  `<path d="M3 17L8.5 11.5L12.5 15L21 7" fill="none" stroke="${GREEN}"` +
  ` stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<circle cx="21" cy="7" r="2.3" fill="${GREEN}"/>`;

const tileSvg = (size, radius) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"` +
  ` viewBox="-6 -6 36 36"><rect x="-6" y="-6" width="36" height="36"` +
  ` rx="${radius}" fill="${TILE}"/>${GLYPH}</svg>`;

const png = (size, radius) =>
  sharp(Buffer.from(tileSvg(size, radius))).png().toBuffer();

// Minimal ICO container that embeds PNG frames (widely supported).
function ico(frames) {
  const dir = Buffer.alloc(6 + frames.length * 16);
  dir.writeUInt16LE(0, 0);
  dir.writeUInt16LE(1, 2);
  dir.writeUInt16LE(frames.length, 4);
  let offset = dir.length;
  frames.forEach(({ size, buffer }, i) => {
    const b = 6 + i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, b);
    dir.writeUInt8(size >= 256 ? 0 : size, b + 1);
    dir.writeUInt16LE(1, b + 4); // color planes
    dir.writeUInt16LE(32, b + 6); // bits per pixel
    dir.writeUInt32LE(buffer.length, b + 8);
    dir.writeUInt32LE(offset, b + 12);
    offset += buffer.length;
  });
  return Buffer.concat([dir, ...frames.map((f) => f.buffer)]);
}

// favicon.ico — rounded dark tile at the classic sizes.
const favSizes = [16, 32, 48];
const favFrames = await Promise.all(
  favSizes.map(async (size) => ({ size, buffer: await png(size, 8) })),
);
await writeFile(join(root, "src/app/favicon.ico"), ico(favFrames));

// apple-icon + PWA icons — full-bleed (the OS applies its own rounded mask).
await writeFile(join(root, "src/app/apple-icon.png"), await png(180, 0));
await writeFile(join(root, "public/icon-192.png"), await png(192, 0));
await writeFile(join(root, "public/icon-512.png"), await png(512, 0));

console.log("Generated favicon.ico, apple-icon.png, icon-192.png, icon-512.png");
