"use client";
import { useLanguage,Text } from "./language";
import Link from "next/link";
import { SnowContact } from "./snow-contact";
import { placePath } from "@/lib/types";
import { useState } from "react";
import { facilityActions,kakaoDirections,naverDirections, normalizePhone, type ActionFacility } from "@/lib/actions";
export function FacilityActions({ facility, detail = true,websiteLabel="홈페이지",onNearby }: { facility: ActionFacility & {current_exhibitions?:number;category?:string;management_agency?:string|null;sigungu?:string|null}; detail?: boolean;websiteLabel?:string;onNearby?:(latitude:number,longitude:number,name:string)=>void }) {
  const {t}=useLanguage();
  const phone = normalizePhone(facility.phone);
  const [copied, setCopied] = useState(false);const [directions,setDirections]=useState("kakao");
  async function copy() { if (phone) { try { await navigator.clipboard.writeText(phone.display); setCopied(true); } catch { setCopied(false); } } }
  return <div className="actions-block"><SnowContact facility={facility}/>{facility.source_id==="seoul-subway"&&<div className="facility-actions">{facility.latitude!=null&&facility.longitude!=null&&(onNearby?<button type="button" onClick={()=>onNearby(facility.latitude!,facility.longitude!,facility.name)}><Text>역 주변 보기</Text></button>:<Link href={`/map?lat=${facility.latitude}&lng=${facility.longitude}&radius=500`} scroll={false}><Text>역 주변 보기</Text></Link>)}</div>}<label className="facility-meta"><Text>길찾기 지도</Text><select aria-label={t("길찾기 지도")} value={directions} onChange={e=>setDirections(e.target.value)}><option value="kakao">Kakao Map</option><option value="naver">Naver Map</option></select></label><div className="facility-actions">{facilityActions(facility, { detail,directions:directions==="naver"?naverDirections:kakaoDirections }).map(a => <a key={a.kind} href={a.href} title={a.title} aria-label={`${facility.name} ${t(a.label)}`} target={a.external ? "_blank" : undefined} rel={a.external ? "noopener noreferrer" : undefined}>{t(a.kind==="homepage"?websiteLabel:a.label)}</a>)}</div>{facility.source_id!=="exhibition"&&<Link href={`/board?facility=${facility.id}`} aria-label={`${facility.name} ${t("시설 정보 오류 신고")}`}><Text>시설 정보 오류 신고</Text></Link>}{!!facility.current_exhibitions&&<Link href={`${placePath(facility)}#exhibitions`}><Text>{`현재 전시 ${facility.current_exhibitions}개 보기`}</Text></Link>}{phone && <div className="phone-copy"><span>{phone.display}</span><button onClick={copy} aria-label={`${facility.name} ${t("전화번호 복사")}`}>{t(copied ? "복사됨" : "번호 복사")}</button><span role="status" className="sr-only">{copied ? t("전화번호를 복사했습니다.") : ""}</span></div>}</div>;
}
