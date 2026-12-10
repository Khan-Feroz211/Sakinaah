// Renders every app icon from docs/brand/app-icon.svg and the web favicon.svg.
// Usage (sharp installed anywhere, e.g. a temp folder):
//   node docs/brand/build-icons.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(process.env.SHARP_FROM ?? import.meta.url);
const sharp = require('sharp');

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const master = fs.readFileSync(path.join(here, 'app-icon.svg'));
const tile = fs.readFileSync(path.join(root, 'artifacts/ramadan-web/public/favicon.svg'));

const out = (p) => {
  const full = path.join(root, p);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  return full;
};

// Full-bleed square, no alpha (iOS rejects icons with transparency).
const square = (size, file) =>
  sharp(master, { density: 300 }).resize(size, size).flatten({ background: '#1b1c3b' }).png().toFile(out(file));

// Rounded tile with transparent corners (legacy Android launchers, web favicon).
const rounded = (svg, size, file) => sharp(svg, { density: 300 }).resize(size, size).png().toFile(out(file));

const jobs = [];

// Web
const web = 'artifacts/ramadan-web/public';
jobs.push(rounded(tile, 32, `${web}/favicon-32.png`));
jobs.push(rounded(tile, 192, `${web}/icon-192.png`));
jobs.push(rounded(tile, 512, `${web}/icon-512.png`));
jobs.push(square(180, `${web}/apple-touch-icon.png`));
jobs.push(square(512, `${web}/icon-maskable-512.png`));

// Android legacy launcher icons
const android = 'artifacts/ramadan-mobile/android/app/src/main/res';
const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [name, size] of Object.entries(densities)) {
  jobs.push(rounded(tile, size, `${android}/mipmap-${name}/ic_launcher.png`));
}

// iOS
const ios = 'artifacts/ramadan-mobile/ios/Runner/Assets.xcassets/AppIcon.appiconset';
const catalog = JSON.parse(fs.readFileSync(path.join(root, ios, 'Contents.json'), 'utf8'));
for (const img of catalog.images) {
  const [w] = img.size.split('x').map(Number);
  const scale = Number(img.scale.replace('x', ''));
  jobs.push(square(Math.round(w * scale), `${ios}/${img.filename}`));
}

await Promise.all(jobs);
console.log(`Rendered ${jobs.length} icons.`);
