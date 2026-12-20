// Run with node scripts/generate-home-map.mjs. Bump the asset version when changing the artwork.
import DottedMap from 'dotted-map';
import { writeFileSync } from 'node:fs';

const map = new DottedMap({ height: 60, grid: 'vertical' });

// Mark GCC Countries in brand blue (#3B82F6) by filling the region
for (let lat = 16.5; lat <= 31.5; lat += 0.5) {
  for (let lng = 36.0; lng <= 60.0; lng += 0.5) {
    let isGCC = false;

    // Northern KSA & Kuwait
    if (lat >= 27.5 && lat <= 31.5 && lng >= 36.0 && lng <= 48.5) {
      if (lng > 39.0 || lat < 29.5) isGCC = true; // Exclude Jordan/Iraq
    }
    // Central/Western KSA
    if (lat >= 20.0 && lat <= 27.5 && lng >= 38.0 && lng <= 48.0) isGCC = true;
    // Southern KSA
    if (lat >= 17.0 && lat <= 20.0 && lng >= 41.5 && lng <= 47.5) isGCC = true;
    // Eastern KSA, Bahrain, Qatar
    if (lat >= 24.0 && lat <= 27.5 && lng >= 48.0 && lng <= 51.5) isGCC = true;
    // UAE & Empty Quarter
    if (lat >= 22.0 && lat <= 26.0 && lng >= 48.0 && lng <= 56.5) {
      if (lat < 25.5 || lng < 55.0) isGCC = true; // Avoid Iran
    }
    // Oman
    if (lat >= 16.5 && lat <= 24.5 && lng >= 52.0 && lng <= 60.0) {
      if (lat < 23.5 || lng > 55.0) isGCC = true;
    }

    if (isGCC) {
      map.addPin({
        lat,
        lng,
        svgOptions: { color: '#3B82F6', radius: 0.52 } // Size > 0.5 removes grid gaps, creating a solid fill
      });
    }
  }
}

let svg = map.getSVG({
  radius: 0.28,
  color: '#a1a1aa', // Tailwind zinc-400 for better contrast
  shape: 'circle',
  backgroundColor: 'transparent',
});

// Preserve the original square grid with one compact path per colour.
const paths = new Map();
for (const [, cx, cy, r, fill] of svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)" fill="([^"]+)" \/>/g)) {
  const x = +(Number(cx) - Number(r)).toFixed(5);
  const y = +(Number(cy) - Number(r)).toFixed(5);
  const size = 2 * Number(r);
  paths.set(fill, (paths.get(fill) ?? '') + `M${x} ${y}h${size}v${size}h-${size}Z`);
}
if (paths.size !== 2) throw new Error('Unexpected world map output');
const shapes = Array.from(paths, ([fill, d]) => `<path fill="${fill}" d="${d}"/>`);
svg = svg.slice(0, svg.indexOf('>') + 1) + shapes.join('\n') + '</svg>\n';
writeFileSync(new URL('../public/home-hero/world-map.v1.svg', import.meta.url), svg);
