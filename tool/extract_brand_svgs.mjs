// Copies the @thesvg brand logos (used by the old React Native app) into
// flutter/assets/icons as plain SVG files.
//
// Run from the project root:  node tool/extract_brand_svgs.mjs
import fs from 'node:fs';
import path from 'node:path';

const SRC = 'node_modules/@thesvg/react-native/dist/icons';
const OUT = 'flutter/assets/icons';

// key used in the app -> [package file, variant] (same choice as category-icon.tsx)
const BRANDS = {
  'brand:openai': ['openai', 'mono'],
  'brand:claude': ['anthropic', 'mono'],
  'brand:notion': ['notion', 'mono'],
  'brand:github': ['github', 'mono'],
  'brand:youtube': ['youtube', 'mono'],
  'brand:apple': ['apple', 'mono'],
  'brand:netflix': ['netflix', 'mono'],
  'brand:aws': ['amazon-web-services', 'light'],
  'brand:deepseek': ['deepseek', 'default'],
  'brand:figma': ['figma', 'default'],
  'brand:spotify': ['spotify', 'default'],
  'brand:google': ['google', 'default'],
  'brand:adobe': ['adobe', 'default'],
};

// SVG keeps these attribute names in camelCase, so they must not be kebab-cased.
const KEEP = new Set([
  'viewBox',
  'preserveAspectRatio',
  'gradientUnits',
  'gradientTransform',
  'clipPathUnits',
  'patternUnits',
  'patternTransform',
  'patternContentUnits',
  'markerWidth',
  'markerHeight',
  'refX',
  'refY',
  'spreadMethod',
  'startOffset',
]);

function attrName(key) {
  if (KEEP.has(key)) return key;
  if (key === 'xmlnsXlink') return 'xmlns:xlink';
  return key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
}

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function render(node) {
  const [tag, attrs, children] = node;
  const parts = Object.entries(attrs || {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${attrName(k)}="${esc(v)}"`);
  const open = parts.length ? `<${tag} ${parts.join(' ')}` : `<${tag}`;
  if (!children || children.length === 0) return `${open}/>`;
  return `${open}>${children.map(render).join('')}</${tag}>`;
}

fs.mkdirSync(OUT, { recursive: true });

for (const [key, [file, variant]] of Object.entries(BRANDS)) {
  const file$ = path.join(SRC, `${file}.js`);
  const text = fs.readFileSync(file$, 'utf8');
  const prefix = 'const _variants = ';
  const start = text.indexOf(prefix);
  if (start < 0) throw new Error(`No variants in ${file$}`);
  const createAt = text.indexOf('createIcon(', start);
  const end = text.lastIndexOf('};', createAt) + 1;
  const variants = JSON.parse(text.slice(start + prefix.length, end));
  const chosen = variants[variant] ?? variants.default;
  const body = chosen.children.map(render).join('');
  const fill = chosen.fill ? ` fill="${chosen.fill}"` : '';
  // flutter_svg does not resolve `currentColor`, so use a solid color. The
  // mono logos are re-colored at draw time with a color filter.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${chosen.viewBox}"${fill}>${body}</svg>`.replaceAll(
    'currentColor',
    '#111111',
  );
  const name = `brand-${key.replace('brand:', '')}.svg`;
  fs.writeFileSync(path.join(OUT, name), svg);
  console.log(`${name}  ${chosen.viewBox}  ${svg.length} bytes`);
}
