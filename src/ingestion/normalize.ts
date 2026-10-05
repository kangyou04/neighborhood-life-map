import { createHash } from "node:crypto";
import { z } from "zod";
import type { Category } from "../lib/categories";
import { safeWebUrl, rawRecordSchema } from "../lib/validation";
import { normalizePhone } from "../lib/actions";
import type { RawRecord } from "./files";
import type { Source } from "./sources";
export const clean = (v: unknown): string | null => typeof v === "string" && v.trim() ? v.trim().replace(/\s+/g, " ") : typeof v === "number" ? String(v) : null;
export function field(r: RawRecord, ...keys: string[]) { for (const k of keys) { const v = clean(r[k]); if (v !== null) return v; } return null; }
export const normalizedText = (v: string) => v.normalize("NFKC").toLowerCase().replace(/[\s()·.,-]/g, "");
export function stableId(value: string) { const h=createHash("sha256").update(value).digest("hex"); return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`; }
const provinceAliases: Record<string,string> = { 서울:"서울특별시", 경기:"경기도", 부산:"부산광역시", 대구:"대구광역시", 인천:"인천광역시", 광주:"광주광역시", 대전:"대전광역시", 울산:"울산광역시", 세종:"세종특별자치시", 강원:"강원특별자치도", 충북:"충청북도", 충남:"충청남도", 전북:"전북특별자치도", 전남:"전라남도", 경북:"경상북도", 경남:"경상남도", 제주:"제주특별자치도", 강원도:"강원특별자치도", 전라북도:"전북특별자치도" };
export function regionFrom(r: RawRecord, address: string | null) {
  const parts = address?.split(" ") ?? [];
  const rawSido = field(r,"시도","시도본부명") || parts[0] || null;
  const sido = rawSido ? provinceAliases[rawSido] || rawSido : null;
  const sigungu = field(r,"시군구") || parts.slice(1,3).filter(p => /[시군구]$/.test(p)).join(" ") || null;
  const dong = field(r,"읍면동(행정동)","행정동") || address?.match(/(?:\s|\()([가-힣\d·]+(?:동|읍|면))(?:\s|\)|$)/)?.[1] || null;
  if (!sido || !/(?:시|도)$/.test(sido)) return { sido: null, sigungu: null, eup_myeon_dong: null, region_id: null };
  const key = [sido,sigungu,dong].filter(Boolean).join(" ");
  return { sido, sigungu, eup_myeon_dong: dong, region_id: `r-${createHash("sha256").update(key).digest("hex").slice(0,16)}` };
}
export function referenceDate(value: string | null) {
  if (!value) return null;
  const normalized = value.replace(/^(\d{4})(\d{2})(\d{2})$/,"$1-$2-$3").replace(/[./]/g,"-");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized) || !Number.isFinite(Date.parse(normalized)) || new Date(normalized).toISOString().slice(0,10) !== normalized) throw new Error("Invalid source reference date");
  return normalized;
}
export function coordinates(r: RawRecord) {
  const lat = field(r,"위도","latitude"), lng = field(r,"경도","longitude");
  if (lat === null || lng === null) return { latitude:null, longitude:null, coordinate_status:"pending" as const };
  const latitude=Number(lat), longitude=Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < 33 || latitude > 39.5 || longitude < 124 || longitude > 132) return { latitude:null, longitude:null, coordinate_status:"failed" as const };
  return { latitude, longitude, coordinate_status:"provided" as const };
}
export type NormalizedFacility = Omit<ReturnType<typeof baseFacility>,"coordinate_status"> & {coordinate_status:"provided"|"pending"|"failed"|"geocoded"};
export function baseFacility(raw: RawRecord, source: Source, category: Category, name: string | null, recordKey: string | null, reference: string | null) {
  rawRecordSchema.parse(raw);
  z.string().min(1).max(500).parse(name);
  const road=field(raw,"소재지도로명주소","도로명주소","주소"); const jibun=field(raw,"소재지지번주소","지번주소");
  if (!road && !jibun && !recordKey) throw new Error("Record has neither address nor source record identity");
  const key=recordKey || createHash("sha256").update([name,road,jibun,field(raw,"개방장소명"),field(raw,"개방시설유형구분")].join("|")).digest("hex");
  const id=stableId(`${source.id}:${key}`);
  const phone=normalizePhone(field(raw,"사용안내전화번호","전화번호"));
  return {
    id, source_id:source.id, source_record_id:key, name:name!, slug:`place-${category.toLowerCase().replaceAll("_","-")}`, category, subcategory:null as string|null,
    ...regionFrom(raw, road || jibun), road_address:road, jibun_address:jibun, address_detail:field(raw,"위치상세정보","DETL_CN"), ...coordinates(raw),
    phone:phone?.display ?? null, is_free:null as boolean|null, fee_text:null as string|null, fee_status:"UNKNOWN" as "FREE"|"PAID"|"PARTIALLY_FREE"|"UNKNOWN", attributes:{} as Record<string,unknown>,
    weekday_hours:null as string|null, weekend_hours:null as string|null, closed_days:field(raw,"휴관일"),
    homepage_url:safeWebUrl(field(raw,"홈페이지주소","홈페이지")), reservation_url:null as string|null,
    management_agency:field(raw,"관리기관명","관리기관","MGC_NM"), source_name:source.name, source_url:source.url, source_license:source.license,
    source_reference_date:referenceDate(field(raw,"데이터기준일자","데이터기준일") || reference), raw_data:raw,
    normalized_name:normalizedText(name!), normalized_address:normalizedText(road || jibun || ""),
  };
}
