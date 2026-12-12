import { clsx, type ClassValue } from "clsx";
import { appUrl } from "@/lib/app-url";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const translit: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya", ґ: "g", є: "ye", і: "i", ї: "yi",
};

export function slugify(input: string): string {
  const normalized = input.toLowerCase().trim();
  const mapped = normalized
    .split("")
    .map((char) => translit[char] ?? (/[a-z0-9]/.test(char) ? char : "-"))
    .join("");
  return mapped.replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "item";
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function formatShortDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit" }).format(date);
}

export function formatCount(value: number): string {
  if (value < 1000) return String(value);
  if (value < 1_000_000) return `${(value / 1000).toFixed(1).replace(".0", "")} тыс.`;
  return `${(value / 1_000_000).toFixed(1).replace(".0", "")} млн`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return "—";
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${rest}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".0", "")} МБ`;
}

export function safeNext(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
}

export function absoluteUrl(pathname: string): string {
  return `${appUrl()}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}
