import type { Request } from "express";

/**
 * Rate-limit key derived from the client address.
 *
 * IPv4 addresses are used as-is. IPv6 addresses are masked to their /64
 * prefix: a single host usually controls a whole /64, so keying on the full
 * address would let it rotate through the subnet and bypass limits.
 * express-rate-limit 7 does not ship an IPv6 helper, so keep this local.
 */
export function clientKey(req: Request): string {
  return normalizeIp(req.ip ?? req.socket.remoteAddress ?? "unknown");
}

function normalizeIp(raw: string): string {
  const ip = raw.trim().replace(/^\[|\]$/g, "").split("%")[0] ?? "";
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mapped?.[1]) return mapped[1];
  if (!ip.includes(":")) return ip || "unknown";

  const [head = "", tail] = ip.split("::");
  const headParts = head ? head.split(":") : [];
  const tailParts = tail ? tail.split(":") : [];
  const missing = Math.max(0, 8 - headParts.length - tailParts.length);
  const groups = [
    ...headParts,
    ...Array.from({ length: missing }, () => "0"),
    ...tailParts,
  ];
  return groups
    .slice(0, 4)
    .map((group) => group.toLowerCase())
    .join(":");
}
