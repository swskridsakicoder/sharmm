export function appUrl() {
  const raw = process.env.APP_URL?.trim() || process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim() || "http://localhost:3000";
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withProtocol.replace(/\/$/, "");
}

export function absoluteUrl(path: string) {
  return `${appUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(value));
}

export function formatCompactDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value));
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/¸/g, "e")
    .replace(/é/g, "i")
    .replace(/[üú]/g, "")
    .replace(/[^a-z0-9à-ÿ\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .replace(/[à-ÿ]/g, (char) => {
      const map: Record<string, string> = {
        à: "a", á: "b", â: "v", ã: "g", ä: "d", å: "e", æ: "zh", ç: "z", è: "i", ê: "k", ë: "l", ì: "m",
        í: "n", î: "o", ï: "p", ð: "r", ñ: "s", ò: "t", ó: "u", ô: "f", õ: "h", ö: "ts", ÷: "ch", ø: "sh",
        ù: "sch", û: "y", ý: "e", þ: "yu", ÿ: "ya",
      };
      return map[char] ?? char;
    })
    .slice(0, 64);
}

export function uniqueSlug(base: string, taken: Set<string>) {
  const clean = slugify(base) || "profile";
  if (!taken.has(clean)) return clean;
  let i = 2;
  while (taken.has(`${clean}-${i}`)) i += 1;
  return `${clean}-${i}`;
}

export function truncate(text: string, max = 140) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}