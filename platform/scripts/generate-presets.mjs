import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const out = path.resolve(process.cwd(), "public", "presets");
await mkdir(out, { recursive: true });

const avatars = [
  ["grid", "Квадраты", "#2947E3", "#E8C547"],
  ["orbit", "Орбита", "#11131A", "#8BD3DD"],
  ["waves", "Волны", "#B42318", "#F4F1E9"],
  ["blocks", "Блоки", "#143D2F", "#E8C547"],
  ["arc", "Арка", "#3B1D54", "#FF7A59"],
  ["dots", "Точки", "#102E45", "#59D5A0"],
];

const covers = [
  ["atlas", "Атлас", "#11131A", "#E8C547"],
  ["signal", "Сигнал", "#2947E3", "#F4F1E9"],
  ["field", "Поле", "#143D2F", "#8BD3DD"],
  ["archive", "Архив", "#4A2B1B", "#EBC49F"],
  ["orbit-cover", "Орбита", "#3B1D54", "#FF7A59"],
  ["matrix", "Матрица", "#102E45", "#59D5A0"],
];

function avatarSvg([, label, bg, accent]) {
  const cells = Array.from({ length: 16 }, (_, i) => {
    const x = (i % 4) * 80;
    const y = Math.floor(i / 4) * 80;
    const fill = i % 3 === 0 ? accent : i % 2 === 0 ? "#ffffff" : bg;
    const opacity = i % 2 === 0 ? 0.85 : 0.35;
    return `<rect x="${x}" y="${y}" width="80" height="80" fill="${fill}" fill-opacity="${opacity}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320" role="img" aria-label="${label}">
  <rect width="320" height="320" fill="${bg}"/>${cells}
  <circle cx="160" cy="160" r="92" fill="none" stroke="${accent}" stroke-width="6"/>
  <text x="160" y="176" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="42" font-weight="700">${label.slice(0, 1)}</text>
</svg>`;
}

function coverSvg([, label, bg, accent]) {
  const lines = Array.from({ length: 12 }, (_, i) =>
    `<path d="M0 ${80 + i * 54} C 300 ${20 + i * 42}, 700 ${180 + i * 38}, 1200 ${60 + i * 52}" fill="none" stroke="${accent}" stroke-opacity="${0.12 + i * 0.045}" stroke-width="2"/>`,
  ).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700" role="img" aria-label="${label}">
  <rect width="1200" height="700" fill="${bg}"/>${lines}
  <rect x="64" y="64" width="1072" height="572" fill="none" stroke="${accent}" stroke-opacity="0.65" stroke-width="2"/>
  <text x="90" y="150" fill="${accent}" font-family="Arial, sans-serif" font-size="22" letter-spacing="8">ПЛАТФОРМА / ШАБЛОН</text>
  <text x="88" y="430" fill="#ffffff" font-family="Arial, sans-serif" font-size="96" font-weight="700">${label.toUpperCase()}</text>
  <text x="90" y="490" fill="#ffffff" fill-opacity="0.65" font-family="Arial, sans-serif" font-size="26">Библиотека оформления платформы</text>
</svg>`;
}

for (const item of avatars) await writeFile(path.join(out, `avatar-${item[0]}.svg`), avatarSvg(item));
for (const item of covers) await writeFile(path.join(out, `cover-${item[0]}.svg`), coverSvg(item));

console.log(`Готово: ${avatars.length + covers.length} шаблонов.`);
