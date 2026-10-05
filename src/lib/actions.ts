import { safeWebUrl } from "./validation";
import { addressOf, placePath, type Facility } from "./types";
export type ActionFacility = Pick<Facility, "id" | "slug" | "name" | "latitude" | "longitude" | "road_address" | "jibun_address" | "address_detail" | "phone" | "homepage_url" | "reservation_url"> & Partial<Pick<Facility,"source_id"|"coordinate_quality">>;
export interface FacilityAction { kind: "phone" | "directions" | "homepage" | "reservation" | "detail"; label: string; href: string; external?: boolean; title?: string }
export function normalizePhone(raw: string | null): { display: string; href: string; value: string } | null {
  if (!raw || !/^[+\d\s().-]+$/.test(raw)) return null;
  let digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+82")) digits = `0${digits.slice(3).replace(/^0/, "")}`;
  if (!/^\d{8,11}$/.test(digits) || ["112", "119"].includes(digits)) return null;
  let display = digits;
  if (digits.length === 8) display = `${digits.slice(0,4)}-${digits.slice(4)}`;
  else if (digits.startsWith("02")) display = `02-${digits.slice(2,-4)}-${digits.slice(-4)}`;
  else display = `${digits.slice(0,3)}-${digits.slice(3,-4)}-${digits.slice(-4)}`;
  return { display, href: `tel:${digits}`, value: digits };
}
export interface DirectionsProvider { link(f: ActionFacility): Pick<FacilityAction, "href" | "title"> | null }
export const kakaoDirections: DirectionsProvider = {
  link(f) {
    if (f.latitude !== null && f.longitude !== null && Number.isFinite(f.latitude) && Number.isFinite(f.longitude) && Math.abs(f.latitude) <= 90 && Math.abs(f.longitude) <= 180) {
      return { href: `https://map.kakao.com/link/to/${encodeURIComponent(f.name)},${f.latitude},${f.longitude}`, title: "카카오맵에서 길찾기" };
    }
    const address = addressOf(f).trim();
    if (address.length < 5 || !/[가-힣]/.test(address) || !/\d|동|읍|면|리/.test(address)) return null;
    return { href: `https://map.kakao.com/link/search/${encodeURIComponent(address)}`, title: "카카오맵에서 주소를 확인한 뒤 길찾기를 선택하세요" };
  },
};
export const naverDirections:DirectionsProvider={
 link(f){
  if(f.latitude!==null&&f.longitude!==null&&Number.isFinite(f.latitude)&&Number.isFinite(f.longitude))return {href:`https://map.naver.com/p/directions/-/${f.longitude},${f.latitude},${encodeURIComponent(f.name)},-/car`,title:"네이버지도에서 길찾기"};
  const address=addressOf(f).trim();return address.length>=5?{href:`https://map.naver.com/p/search/${encodeURIComponent(address)}`,title:"네이버지도에서 주소 확인"}:null;
 }
};
export function facilityActions(f: ActionFacility, { detail = true, directions = kakaoDirections }: { detail?: boolean; directions?: DirectionsProvider } = {}): FacilityAction[] {
  const result: FacilityAction[] = [];
  const phone = normalizePhone(f.phone);
  if (phone) result.push({ kind: "phone", label: "전화하기", href: phone.href, title: phone.display });
  const route = directions.link(["SUSPECT","INVALID"].includes(f.coordinate_quality||"")?{...f,latitude:null,longitude:null}:f);
  if (route) result.push({ kind: "directions", label: "길찾기", external: true, ...route });
  const homepage = safeWebUrl(f.homepage_url);
  const reservation = safeWebUrl(f.reservation_url);
  if (homepage) result.push({ kind: "homepage", label: "홈페이지", href: homepage, external: true });
  if (reservation) result.push({ kind: "reservation", label: "예약하기", href: reservation, external: true });
  if (detail) result.push({ kind: "detail", label: "상세정보", href: placePath(f) });
  return result;
}
