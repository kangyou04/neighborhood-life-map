import { z } from "zod";
import { categories } from "./categories";
export const searchSchema = z.object({
  q: z.string().trim().max(120).default(""),
  category: z.enum(["restroom","parking","bike","rental","performance","subway", "free", "police", "fire", "119", "shade", "snow-box", "childcare", "museum", "art-museum", "culture", "community-center", "district-office", "free-museum", "exhibition", "free-exhibition"]).optional(),
  categories: z.string().max(200).refine(value=>{const keys=value.split(",");return keys.length<=categories.length&&keys.every(key=>categories.some(c=>c.key===key))&&new Set(keys).size===keys.length;},"시설 종류를 확인하세요.").optional(),
  crime:z.enum(["1"]).optional(),
  viewport:z.string().max(160).regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/).optional(),
  region: z.string().regex(/^r-[0-9a-f]{16}$/).optional(),
  subtype: z.enum(["PUBLIC","PRIVATE","HOME","WORKPLACE","COOPERATIVE","SOCIAL_WELFARE","OTHER"]).optional(),
  free: z.enum(["1"]).optional(),
  period: z.enum(["current","week","weekend","month"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().refine(n => [500, 1000, 3000].includes(n)).optional(),
  bbox: z.string().max(160).regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/).optional(),
}).superRefine((v, ctx) => {
  if ((v.lat === undefined) !== (v.lng === undefined) || (v.radius !== undefined && v.lat === undefined)) {
    ctx.addIssue({ code: "custom", message: "위도와 경도를 함께 입력하세요." });
  }
  for(const bounds of [v.bbox,v.viewport].filter(Boolean)) {
    const [w, s, e, n] = bounds!.split(",").map(Number);
    if (w < -180 || e > 180 || s < -90 || n > 90 || w >= e || s >= n) ctx.addIssue({ code: "custom", message: "지도 범위가 올바르지 않습니다." });
  }
});
export type SearchInput = z.infer<typeof searchSchema>;
export const rawRecordSchema = z.record(z.string(), z.unknown());
export function safeWebUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.includes(":") ? value.trim() : `https://${value.trim()}`);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password && /\./.test(url.hostname) && !/[\s가-힣]/.test(url.hostname) ? url.href : null;
  } catch { return null; }
}
