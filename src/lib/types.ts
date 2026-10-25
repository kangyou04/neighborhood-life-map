import type { Category } from "./categories";
export interface Facility {
  id: string; source_id: string; name: string; slug: string; category: Category; subcategory: string | null;
  region_id: string | null; sido: string | null; sigungu: string | null; eup_myeon_dong: string | null;
  road_address: string | null; jibun_address: string | null; address_detail: string | null;
  latitude: number | null; longitude: number | null; coordinate_status: "provided" | "pending" | "failed" | "geocoded";
  coordinate_source?: "OFFICIAL"|"GEOCODED"|"TRANSFORMED"|"MANUAL"|"UNKNOWN";
  coordinate_quality?: "VERIFIED"|"NORMAL"|"SUSPECT"|"INVALID"|"UNKNOWN";
  phone: string | null; is_free: boolean | null; fee_text: string | null;
  weekday_hours: string | null; weekend_hours: string | null; closed_days: string | null; homepage_url: string | null; reservation_url: string | null;
  fee_status: "FREE"|"PAID"|"PARTIALLY_FREE"|"UNKNOWN"; attributes: Record<string,unknown>;
  management_agency: string | null; source_name: string; source_url: string; source_license: string | null;
  source_reference_date: string | null; last_synced_at: string; updated_at: string; distance_m?: number | null; current_exhibitions?:number;
}
export interface Region { id: string; slug: string; name: string; sido: string; sigungu: string | null; eup_myeon_dong: string | null; count: number }
export interface SearchResult { facilities: Facility[]; regions: Region[]; total: number; page: number; available: boolean; notices?:string[] }
export const placePath = (f: Pick<Facility, "slug" | "id"> & Partial<Pick<Facility,"source_id">>) => f.source_id?.startsWith("discovery-")?`/discover/${encodeURIComponent(f.id)}`:f.source_id==="seoul-subway"?`/subway/${f.slug.replace(/^subway-/,"")}`:f.source_id==="exhibition"?`/exhibition/${f.slug}-${f.id}`:`/place/${f.slug}-${f.id}`;
export const addressOf = (f: Pick<Facility, "road_address" | "jibun_address" | "address_detail">) => [f.road_address || f.jibun_address, f.address_detail].filter(Boolean).join(" ");
