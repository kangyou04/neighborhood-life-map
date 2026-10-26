"use client";
import {trackAnalytics} from "@/lib/analytics";
import { useLanguage,Text } from "./language";
import Link from "next/link";
import { SnowContact } from "./snow-contact";
import { placePath } from "@/lib/types";
import { useState } from "react";
import { facilityActions,kakaoDirections,naverDirections, normalizePhone, type ActionFacility } from "@/lib/actions";
export function FacilityActions({ facility, detail = true,compact=false,websiteLabel="홈페이지" }: { facility: ActionFacility & {current_exhibitions?:number;category?:string;management_agency?:string|null;sigungu?:string|null}; detail?: boolean;compact?:boolean;websiteLabel?:string;onNearby?:(latitude:number,longitude:number,name:string)=>void }) {
  const {t}=useLanguage();
  const isSubway = facility.category==="SUBWAY_STATION"||facility.source_id==="seoul-subway";
  const phone = normalizePhone(facility.phone);
  const [copied, setCopied] = useState(false);const [directions,setDirections]=useState("kakao");
  async function copy() { if (phone) { try { await navigator.clipboard.writeText(phone.display); setCopied(true); } catch { setCopied(false); } } }
  return <div className="actions-block"><SnowContact facility={facility}/>{!isSubway&&<label className="facility-meta"><Text>길찾기 지도</Text><select aria-label={t("길찾기 지도")} value={directions} onChange={e=>setDirections(e.target.value)}><option value="kakao">Kakao Map</option><option value="naver">Naver Map</option></select></label>}<div className="facility-actions">{facilityActions(facility, { detail,directions:directions==="naver"?naverDirections:kakaoDirections }).filter(a=>a.kind!=="phone"&&(!compact||a.kind!=="homepage")&&(!isSubway||(a.kind!=="directions"&&a.kind!=="detail"))).map(a => <a onClick={()=>{const name=({phone:"call_click",directions:"directions_click",homepage:"website_click",reservation:"reservation_click"} as const)[a.kind as "phone"|"directions"|"homepage"|"reservation"];if(name)trackAnalytics(name,{category:facility.category,source_component:"facility_actions"});}} key={a.kind} href={a.href} title={a.title} aria-label={`${facility.name} ${t(a.label)}`} target={a.external ? "_blank" : undefined} rel={a.external ? "noopener noreferrer" : undefined}>{t(a.kind==="homepage"?websiteLabel:a.label)}</a>)}</div>{facility.source_id!=="exhibition"&&!facility.source_id?.startsWith("discovery-")&&<Link href={`/board?facility=${facility.id}`} aria-label={`${facility.name} ${t("시설 정보 오류 신고")}`}><Text>시설 정보 오류 신고</Text></Link>}{!!facility.current_exhibitions&&<Link href={`${placePath(facility)}#exhibitions`}><Text>{`현재 전시 ${facility.current_exhibitions}개 보기`}</Text></Link>}{phone && <div className="phone-copy"><a href={phone.href} aria-label={`${facility.name} ${t("전화하기")}`} onClick={()=>trackAnalytics("call_click",{category:facility.category,source_component:"facility_actions"})}>{phone.display}</a><button onClick={copy} aria-label={`${facility.name} ${t("전화번호 복사")}`}>{t(copied ? "복사됨" : "번호 복사")}</button><span role="status" className="sr-only">{copied ? t("전화번호를 복사했습니다.") : ""}</span></div>}</div>;
}
