// Generates the app icon (a travel hedgehog) as PNGs at every size the PWA manifest
// needs, plus the SVG favicon. Uses `sharp` to rasterize hand-authored SVG —
// no browser needed, unlike the Playwright approach in sibling projects.
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');
mkdirSync(publicDir, { recursive: true });

const BG = '#163c3b'; // distinct from DTS charcoal
const GOLD = '#cf933f';
const CREAM = '#ffedcd';
const DARK = '#493223';
const TEAL = '#387e82';

// Bold, simplified suitcase-holding hedgehog. A single silhouette and generous
// margins keep it recognisable at favicon and home-screen sizes.
const hedgehogGroup = `<g>
  <path fill="${GOLD}" d="M18 75 Q10 75 18 63 L11 64 Q8 64 13 57 L22 47 L13 48 Q9 48 13 43 Q22 33 35 29 L25 25 Q20 22 27 20 Q40 17 52 24 L48 13 Q46 9 51 11 Q72 16 74 37 L78 61 Q76 87 49 87 Q26 87 18 75Z"/>
  <path fill="${DARK}" d="M45 43 C35 38 38 26 48 27 Q56 27 59 32 L57 43Z"/>
  <path fill="${CREAM}" d="M47 40 Q39 36 44 32 Q50 28 56 34 Q66 24 75 34 Q82 38 91 37 Q90 47 79 52 Q72 55 73 65 L76 80 Q80 87 70 87 H62 Q56 86 56 81 Q54 87 45 87 Q29 87 33 69 Q35 55 47 40Z"/>
  <circle cx="69" cy="40" r="2.7" fill="${DARK}"/>
  <circle cx="90" cy="37" r="3.2" fill="${DARK}"/>
  <rect x="70" y="48" width="13" height="11" rx="3" fill="none" stroke="${DARK}" stroke-width="3"/>
  <rect x="61" y="56" width="31" height="27" rx="5" fill="${TEAL}" stroke="${DARK}" stroke-width="2"/>
  <path d="M69 57 V82 M84 57 V82" stroke="${GOLD}" stroke-width="3"/>
  <rect x="74" y="66" width="5" height="4" rx="1" fill="${CREAM}"/>
  <path d="M48 58 Q54 65 64 61 Q70 59 71 65 Q70 71 59 72 Q50 73 44 68" fill="${CREAM}" stroke="${DARK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <ellipse cx="87" cy="65" rx="3.8" ry="4.5" fill="${CREAM}" stroke="${DARK}" stroke-width="1.5"/>
</g>`;

// "any" purpose: rounded corners, hedgehog at its natural scale/position.
// Used for favicon.svg, pwa-*.png, and apple-touch-icon.
function svgAny(rounded) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="${rounded ? 18 : 0}" fill="${BG}" />
  ${hedgehogGroup}
</svg>
`;
}

// "maskable" purpose: OS icon masks clip anything outside a centered ~80%
// safe zone, so the hedgehog is shrunk and recentered; background fills
// edge-to-edge with no rounding (the mask supplies the shape).
function svgMaskable() {
  const bboxCx = 51, bboxCy = 49; // approximate hedgehog bounding-box center
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${BG}" />
  <g transform="translate(50 50) scale(0.65) translate(${-bboxCx} ${-bboxCy})">
    ${hedgehogGroup}
  </g>
</svg>
`;
}

const svgFaviconAndAny = svgAny(true);
const svgApple = svgAny(false);
const svgMask = svgMaskable();

writeFileSync(join(publicDir, 'favicon.svg'), svgFaviconAndAny);

async function rasterize(svg, size, outFile) {
  await sharp(Buffer.from(svg), { density: 384 })
    .resize(size, size)
    .png()
    .toFile(join(publicDir, outFile));
}

await rasterize(svgFaviconAndAny, 192, 'pwa-192x192.png');
await rasterize(svgFaviconAndAny, 512, 'pwa-512x512.png');
await rasterize(svgMask, 512, 'pwa-512x512-maskable.png');
await rasterize(svgApple, 180, 'apple-touch-icon.png');

console.log(
  'Wrote favicon.svg, pwa-192x192.png, pwa-512x512.png, pwa-512x512-maskable.png, apple-touch-icon.png',
);
