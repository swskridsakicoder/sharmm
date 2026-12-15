import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { NextResponse } from "next/server";
import { parseJson, jsonError, requireAuth } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { query } from "@/lib/db";
import { storeBytes } from "@/lib/storage";
import type { MediaAsset } from "@/types";

export type Preset = { id: string; label: string; kind: "avatar" | "cover"; width: number; height: number; path: string };
const svg = (body: string, w: number, h: number) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`;
const a = (bg: string, fg: string, extra: string) => svg(`<rect width="320" height="320" fill="${bg}"/>${extra}<rect x="28" y="28" width="264" height="264" fill="none" stroke="${fg}" stroke-opacity=".25"/>`,320,320);
const c = (bg: string, extra: string) => svg(`<rect width="1200" height="700" fill="${bg}"/>${extra}`,1200,700);
const data: Record<string, string> = {
  "avatar-grid": a("#181818","#f3f2ee",`<g fill="#f3f2ee" fill-opacity=".18">${[0,1,2,3].flatMap(r=>[0,1,2,3].map(col=>`<rect x="${52+col*56}" y="${52+r*56}" width="28" height="28"/>`)).join("")}</g>`),
  "avatar-orbit": a("#202126","#f3f2ee",`<circle cx="160" cy="160" r="92" fill="none" stroke="#f3f2ee" stroke-opacity=".35" stroke-width="2"/><circle cx="160" cy="160" r="18" fill="#ff5e3a"/><circle cx="252" cy="160" r="10" fill="#f3f2ee"/>`),
  "avatar-waves": a("#1c1c1c","#f3f2ee",`<g fill="none" stroke="#f3f2ee" stroke-opacity=".35" stroke-width="2">${[0,1,2,3,4].map(i=>`<path d="M20 ${90+i*30} C 90 ${60+i*30}, 150 ${120+i*30}, 220 ${90+i*30} S 290 ${120+i*30}, 300 ${90+i*30}"/>`).join("")}</g>`),
  "avatar-blocks": a("#171717","#f3f2ee",`<rect x="54" y="54" width="96" height="96" fill="#ff5e3a"/><rect x="170" y="54" width="96" height="96" fill="#f3f2ee" fill-opacity=".12"/><rect x="54" y="170" width="96" height="96" fill="#f3f2ee" fill-opacity=".12"/><rect x="170" y="170" width="96" height="96" fill="#f3f2ee"/>`),
  "avatar-arc": a("#1d1d1d","#f3f2ee",`<path d="M70 230 A 110 110 0 0 1 250 230" fill="none" stroke="#ff5e3a" stroke-width="18"/><path d="M100 230 A 80 80 0 0 1 220 230" fill="none" stroke="#f3f2ee" stroke-opacity=".35" stroke-width="2"/>`),
  "avatar-dots": a("#191919","#f3f2ee",`<g fill="#f3f2ee">${Array.from({length:64},(_,i)=>`<circle cx="${52+(i%8)*31}" cy="${52+Math.floor(i/8)*31}" r="${i%9===0?6:3}" fill-opacity="${i%9===0?1:.25}"/>`).join("")}</g>`),
  "cover-atlas": c("#171717",`<g stroke="#f3f2ee" stroke-opacity=".18" stroke-width="2" fill="none">${[0,1,2,3,4].map(i=>`<circle cx="${260+i*140}" cy="340" r="${90+i*45}"/>`).join("")}</g><line x1="0" y1="520" x2="1200" y2="520" stroke="#ff5e3a" stroke-width="3"/>`),
  "cover-signal": c("#1b1b1b",`<g fill="#f3f2ee">${Array.from({length:40},(_,i)=>`<rect x="${60+i*28}" y="${350 - (i%7)*28}" width="10" height="${80+(i%7)*28}" fill-opacity="${.12 + (i%5)*.12}"/>`).join("")}</g><circle cx="980" cy="180" r="12" fill="#ff5e3a"/>`),
  "cover-field": c("#1a1a1a",`<g stroke="#f3f2ee" stroke-opacity=".14" stroke-width="1">${Array.from({length:20},(_,i)=>`<line x1="0" y1="${i*35}" x2="1200" y2="${i*35}"/>`).join("")}${Array.from({length:30},(_,i)=>`<line x1="${i*40}" y1="0" x2="${i*40}" y2="700"/>`).join("")}</g><rect x="120" y="140" width="420" height="220" fill="none" stroke="#ff5e3a" stroke-width="3"/>`),
  "cover-archive": c("#181818",`<text x="80" y="280" font-family="Georgia,serif" font-size="180" fill="#f3f2ee" fill-opacity=".08">ARCHIVE</text><line x1="80" y1="560" x2="1120" y2="560" stroke="#f3f2ee" stroke-opacity=".2"/><rect x="80" y="500" width="220" height="10" fill="#ff5e3a"/>`),
  "cover-orbit-cover": c("#1d1d1d",`<circle cx="860" cy="320" r="220" fill="none" stroke="#f3f2ee" stroke-opacity=".16" stroke-width="2"/><circle cx="860" cy="320" r="120" fill="none" stroke="#f3f2ee" stroke-opacity=".28" stroke-width="2"/><circle cx="860" cy="320" r="20" fill="#ff5e3a"/><circle cx="420" cy="320" r="3" fill="#f3f2ee"/>`),
  "cover-matrix": c("#151515",`<g fill="#f3f2ee" fill-opacity=".09" font-family="monospace" font-size="22">${Array.from({length:10},(_,r)=>Array.from({length:18},(_,col)=>`<text x="${40+col*64}" y="${70+r*62}">${((r*7+col*13)%2)===0?"01":"10"}</text>`).join("")).join("")}</g><rect x="820" y="120" width="240" height="240" fill="none" stroke="#ff5e3a" stroke-width="3"/>`),
};
export const presets: Preset[] = [
  { id: "avatar-grid", label: "Сетка", kind: "avatar", path: "avatar-grid.svg", width: 320, height: 320 },
  { id: "avatar-orbit", label: "Орбита", kind: "avatar", path: "avatar-orbit.svg", width: 320, height: 320 },
  { id: "avatar-waves", label: "Волны", kind: "avatar", path: "avatar-waves.svg", width: 320, height: 320 },
  { id: "avatar-blocks", label: "Блоки", kind: "avatar", path: "avatar-blocks.svg", width: 320, height: 320 },
  { id: "avatar-arc", label: "Арка", kind: "avatar", path: "avatar-arc.svg", width: 320, height: 320 },
  { id: "avatar-dots", label: "Точки", kind: "avatar", path: "avatar-dots.svg", width: 320, height: 320 },
  { id: "cover-atlas", label: "Атлас", kind: "cover", path: "cover-atlas.svg", width: 1200, height: 700 },
  { id: "cover-signal", label: "Сигнал", kind: "cover", path: "cover-signal.svg", width: 1200, height: 700 },
  { id: "cover-field", label: "Поле", kind: "cover", path: "cover-field.svg", width: 1200, height: 700 },
  { id: "cover-archive", label: "Архив", kind: "cover", path: "cover-archive.svg", width: 1200, height: 700 },
  { id: "cover-orbit-cover", label: "Орбита", kind: "cover", path: "cover-orbit-cover.svg", width: 1200, height: 700 },
  { id: "cover-matrix", label: "Матрица", kind: "cover", path: "cover-matrix.svg", width: 1200, height: 700 },
];
export function findPreset(id: string) { return presets.find((preset) => preset.id === id); }
export function presetBytes(id: string) { const d = data[id]; return d ? Buffer.from(decodeURIComponent(d.split(",")[1]), "utf8") : null; }