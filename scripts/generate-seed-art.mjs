/**
 * Generates the demo artwork shipped with the seed data.
 *
 * The demo used to point at picsum.photos / pravatar.cc. Those hosts are
 * unreliable (and blocked in some networks), so every cover, avatar and banner
 * is now a small self-hosted SVG. Run `pnpm run art` after changing palettes.
 *
 * Output: artifacts/music-platform/public/media/seed/*.svg
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT_DIR = path.resolve(
  import.meta.dirname,
  "../artifacts/music-platform/public/media/seed",
);

const FONT = "Inter, 'Segoe UI', system-ui, -apple-system, sans-serif";

/** Deterministic PRNG so the artwork is stable between runs. */
function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const grain = (id, opacity) => `
    <filter id="${id}" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
      <feComponentTransfer><feFuncA type="linear" slope="${opacity}" /></feComponentTransfer>
    </filter>`;

const artists = {
  severny: {
    name: "Северный шум",
    initials: "СШ",
    palette: {
      bg: "#0d1720",
      deep: "#132b3a",
      mid: "#3f7f96",
      soft: "#a8c6d2",
      light: "#e9f1f4",
    },
  },
  nika: {
    name: "Ника Лунная",
    initials: "НЛ",
    palette: {
      bg: "#241322",
      deep: "#40203a",
      mid: "#a2597a",
      soft: "#f0a8b9",
      light: "#ffeede",
    },
  },
  okean: {
    name: "Океан внутри",
    initials: "ОВ",
    palette: {
      bg: "#04191f",
      deep: "#0b2f3a",
      mid: "#2b7b8a",
      soft: "#93cdd6",
      light: "#e2f5f7",
    },
  },
  listener: {
    name: "Мария Соколова",
    initials: "МС",
    palette: {
      bg: "#1a1a1f",
      deep: "#2a2a33",
      mid: "#6b6f85",
      soft: "#b9bdd0",
      light: "#f2f3f8",
    },
  },
};

const motifs = {
  arcs: (p) => {
    const lines = [];
    for (let i = 0; i < 9; i++) {
      const r = 120 + i * 78;
      lines.push(
        `<circle cx="180" cy="760" r="${r}" fill="none" stroke="${i % 3 === 0 ? p.light : p.mid}" stroke-opacity="${0.5 - i * 0.04}" stroke-width="${i % 3 === 0 ? 2 : 1}" />`,
      );
    }
    return lines.join("");
  },
  wind: (p) => {
    const rand = rng(7);
    const lines = [];
    for (let i = 0; i < 16; i++) {
      const y = 80 + i * 50;
      const bend = 60 + rand() * 220;
      lines.push(
        `<path d="M-40 ${y} Q ${220 + rand() * 200} ${y - bend} ${940} ${y + rand() * 30}" fill="none" stroke="${i % 4 === 0 ? p.light : p.soft}" stroke-opacity="${0.16 + rand() * 0.3}" stroke-width="${1 + rand() * 2}" stroke-linecap="round" />`,
      );
    }
    return lines.join("");
  },
  letter: (p) => `
    <g transform="rotate(-8 450 470)">
      <rect x="230" y="250" width="440" height="330" fill="${p.deep}" stroke="${p.soft}" stroke-opacity="0.5" />
      <path d="M230 250 L450 460 L670 250" fill="none" stroke="${p.soft}" stroke-opacity="0.65" stroke-width="2" />
      <rect x="290" y="520" width="320" height="3" fill="${p.soft}" fill-opacity="0.35" />
      <rect x="290" y="548" width="220" height="3" fill="${p.soft}" fill-opacity="0.22" />
    </g>`,
  moon: (p) => `
    <circle cx="560" cy="330" r="190" fill="url(#moon)" />
    <g stroke="${p.soft}" stroke-opacity="0.28" stroke-width="2">
      <path d="M120 620 H780 M120 740 H780" />
      <path d="M250 560 V860 M450 560 V860 M650 560 V860" />
    </g>`,
  blobs: (p) => `
    <g filter="url(#soft)">
      <ellipse cx="330" cy="360" rx="250" ry="210" fill="${p.mid}" fill-opacity="0.55" />
      <ellipse cx="640" cy="560" rx="220" ry="180" fill="${p.soft}" fill-opacity="0.35" />
      <ellipse cx="470" cy="700" rx="300" ry="120" fill="${p.light}" fill-opacity="0.12" />
    </g>`,
  bars: (p) => {
    const rand = rng(23);
    const bars = [];
    for (let i = 0; i < 26; i++) {
      const h = 90 + rand() * 520;
      bars.push(
        `<rect x="${70 + i * 30}" y="${760 - h}" width="10" height="${h}" fill="${i % 5 === 0 ? p.light : p.soft}" fill-opacity="${0.18 + rand() * 0.4}" />`,
      );
    }
    return bars.join("");
  },
  waves: (p) => {
    const layers = [];
    for (let i = 0; i < 6; i++) {
      const y = 430 + i * 62;
      const amp = 26 + i * 12;
      layers.push(
        `<path d="M-40 ${y} C 180 ${y - amp} 320 ${y + amp} 480 ${y} S 780 ${y - amp} 940 ${y}" fill="none" stroke="${i % 2 ? p.soft : p.light}" stroke-opacity="${0.42 - i * 0.05}" stroke-width="${2.5 - i * 0.2}" />`,
      );
    }
    return layers.join("");
  },
  horizon: (p) => {
    const rand = rng(41);
    const dots = [];
    for (let x = 0; x < 18; x++) {
      for (let y = 0; y < 5; y++) {
        if (rand() > 0.55) {
          dots.push(
            `<circle cx="${80 + x * 44}" cy="${600 + y * 34}" r="${1.4 + rand() * 1.8}" fill="${p.light}" fill-opacity="${0.2 + rand() * 0.5}" />`,
          );
        }
      }
    }
    return `<rect x="0" y="520" width="900" height="2" fill="${p.light}" fill-opacity="0.5" />${dots.join("")}`;
  },
};

const tracks = [
  { file: "tishe-track-1", artist: "severny", album: "Дом у леса", motif: "arcs" },
  { file: "tishe-track-2", artist: "severny", album: "Дом у леса", motif: "wind" },
  { file: "tishe-track-3", artist: "severny", album: "Между строк", motif: "letter" },
  { file: "tishe-track-4", artist: "nika", album: "Кухня", motif: "moon" },
  { file: "tishe-track-5", artist: "nika", album: "Кухня", motif: "blobs" },
  { file: "tishe-track-6", artist: "nika", album: "Кухня", motif: "bars" },
  { file: "tishe-track-7", artist: "okean", album: "Глубина", motif: "waves" },
  { file: "tishe-track-8", artist: "okean", album: "Глубина", motif: "horizon" },
];

function coverSvg({ artist, album, motif }) {
  const a = artists[artist];
  const p = a.palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="900" height="900" role="img" aria-label="${a.name} — ${album}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bg}" />
      <stop offset="1" stop-color="${p.deep}" />
    </linearGradient>
    <radialGradient id="moon" cx="0.4" cy="0.35" r="0.75">
      <stop offset="0" stop-color="${p.light}" />
      <stop offset="1" stop-color="${p.mid}" stop-opacity="0.85" />
    </radialGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="48" />
    </filter>
    ${grain("grain", 0.16)}
  </defs>
  <rect width="900" height="900" fill="url(#bg)" />
  ${motifs[motif](p)}
  <rect width="900" height="900" filter="url(#grain)" opacity="0.5" />
  <g font-family="${FONT}" fill="${p.light}">
    <text x="64" y="806" font-size="30" letter-spacing="6" fill-opacity="0.92">${a.name.toUpperCase()}</text>
    <text x="64" y="850" font-size="22" letter-spacing="2" fill-opacity="0.55">${album}</text>
  </g>
</svg>
`;
}

function avatarSvg(artist) {
  const a = artists[artist];
  const p = a.palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="${a.name}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.deep}" />
      <stop offset="1" stop-color="${p.bg}" />
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.soft}" />
      <stop offset="1" stop-color="${p.mid}" />
    </linearGradient>
    ${grain("grain", 0.12)}
  </defs>
  <rect width="512" height="512" fill="url(#bg)" />
  <circle cx="392" cy="120" r="150" fill="url(#accent)" fill-opacity="0.28" />
  <circle cx="120" cy="430" r="120" fill="${p.mid}" fill-opacity="0.22" />
  <rect width="512" height="512" filter="url(#grain)" opacity="0.4" />
  <text x="256" y="256" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-size="168" letter-spacing="4" fill="${p.light}" fill-opacity="0.92">${a.initials}</text>
</svg>
`;
}

function bannerSvg(artist, motif) {
  const a = artists[artist];
  const p = a.palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 600" width="1600" height="600" role="img" aria-label="${a.name}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bg}" />
      <stop offset="0.6" stop-color="${p.deep}" />
      <stop offset="1" stop-color="${p.mid}" stop-opacity="0.9" />
    </linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="60" />
    </filter>
    ${grain("grain", 0.14)}
  </defs>
  <rect width="1600" height="600" fill="url(#bg)" />
  <g filter="url(#soft)">
    <ellipse cx="1180" cy="180" rx="380" ry="240" fill="${p.soft}" fill-opacity="0.35" />
    <ellipse cx="320" cy="520" rx="420" ry="220" fill="${p.mid}" fill-opacity="0.4" />
  </g>
  <rect width="1600" height="600" filter="url(#grain)" opacity="0.4" />
  <text x="96" y="470" font-family="${FONT}" font-size="86" letter-spacing="2" fill="${p.light}" fill-opacity="0.94">${a.name}</text>
</svg>
`;
}

const files = new Map();

for (const track of tracks) {
  files.set(`${track.file}.svg`, coverSvg(track));
}

for (const [key, motif] of [
  ["severny", "wind"],
  ["nika", "blobs"],
  ["okean", "waves"],
]) {
  files.set(`${key}-avatar.svg`, avatarSvg(key));
  files.set(`${key}-banner.svg`, bannerSvg(key, motif));
}

files.set("listener-avatar.svg", avatarSvg("listener"));

await mkdir(OUT_DIR, { recursive: true });
await Promise.all(
  [...files].map(([name, svg]) => writeFile(path.join(OUT_DIR, name), svg, "utf8")),
);

console.log(`Wrote ${files.size} SVG files to ${path.relative(process.cwd(), OUT_DIR)}`);
