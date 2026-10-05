import {siteUrl} from "@/lib/site-url";
import {headers} from "next/headers";
import {safeWebUrl} from "@/lib/validation";
import { Text } from "@/components/language";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { EventCard } from "@/components/event-card";
import { getEvent,searchEvents } from "@/services/events";
import { eventStatus } from "@/lib/event-dates";
import { exhibitionPath,exhibitionFacility,feeLabels } from "@/lib/event-types";
import { FacilityActions } from "@/components/facility-actions";
import { MapView } from "@/components/map-view";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slugId:string}>}):Promise<Metadata>{const e=await getEvent((await params).slugId);if(!e)return {title:"전시를 찾을 수 없습니다",robots:{index:false}};return {title:e.title,description:`${e.title} · ${e.venue_name||"장소 미제공"} · ${e.start_date||""} ~ ${e.end_date||""}`,alternates:{canonical:exhibitionPath(e)},openGraph:{title:e.title,url:exhibitionPath(e)}};}
export default async function ExhibitionPage({params}:{params:Promise<{slugId:string}>}){const {slugId}=await params,e=await getEvent(slugId);if(!e)notFound();if(exhibitionPath(e)!==`/exhibition/${slugId}`)redirect(exhibitionPath(e));const labels={UPCOMING:"예정",ONGOING:"진행 중",ENDED:"종료",UNKNOWN:"기간 미확인"},f=exhibitionFacility(e);
  const nearby=e.latitude!==null&&e.longitude!==null?await searchEvents({q:"",page:1,lat:e.latitude,lng:e.longitude,radius:3000}):null;
  const regional=e.region_id?await searchEvents({q:"",page:1,category:"exhibition"},e.region_id):null;const freeRegional=e.region_id?await searchEvents({q:"",page:1,category:"free-exhibition"},e.region_id):null;
  const fields=[["상태",labels[eventStatus(e.start_date,e.end_date)]],["전시 기간",`${e.start_date||"시작일 미제공"} ~ ${e.end_date||"종료일 미제공"}`],["운영 시간",e.start_time],["장소",e.venue_name],["주소",e.road_address||e.jibun_address],["요금",feeLabels[e.fee_status]],["관람료 안내",e.fee_text],["주최",e.organizer]].filter(([,v])=>v);
  const crumbs={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"우리동네 생활지도",item:siteUrl()},{"@type":"ListItem",position:2,name:e.title,item:new URL(exhibitionPath(e),siteUrl()).href}]};
  return <div className="page-shell"><script nonce={(await headers()).get("x-nonce")||undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(crumbs).replace(/</g,"\\u003c")}}/><nav className="breadcrumb"><Link href="/"><Text>{"홈"}</Text></Link> / <Link href="/search?category=exhibition"><Text>{"전시"}</Text></Link> / {e.title}</nav><span className="section-kicker"><Text>{"전시 안내"}</Text></span><h1>{e.title}</h1><FacilityActions facility={f} detail={false} websiteLabel="공식정보"/><dl className="detail-fields">{fields.map(([k,v])=><div key={k} className="detail-row"><dt><Text>{k!}</Text></dt><dd><Text>{v!}</Text></dd></div>)}</dl>{e.description&&<section><h2><Text>{"전시 소개"}</Text></h2><p style={{whiteSpace:"pre-wrap"}}>{e.description}</p></section>}{e.latitude!==null&&e.longitude!==null&&<div style={{height:320}}><MapView facilities={[f]} interactive={false}/></div>}{e.facility_id&&<Link href={`/place/place-${e.facility_id}`}><Text>{"시설 상세정보"}</Text></Link>}<section className="source-box"><h2><Text>{"데이터 출처"}</Text></h2><p>{e.source_name}</p><p><Text>데이터 기준일:</Text> {e.source_reference_date||"미제공"}</p><p><Text>마지막 동기화:</Text> {new Date(e.last_synced_at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</p>{e.source_license&&<p>{e.source_license}</p>}<a href={safeWebUrl(e.source_url)||undefined} target="_blank" rel="noopener noreferrer"><Text>{"공식 출처 확인"}</Text></a></section>{regional&&regional.total>0&&<Link href={`/region/${e.region_id}/exhibition`}><Text>{"이 지역 현재 전시"}</Text></Link>}{freeRegional&&freeRegional.total>0&&<Link href={`/region/${e.region_id}/free-exhibition`}><Text>{"이 지역 무료 전시"}</Text></Link>}{nearby&&nearby.events.some(item=>item.id!==e.id)&&<section><h2><Text>{"주변 현재 전시"}</Text></h2><div className="facility-list">{nearby.events.filter(item=>item.id!==e.id).slice(0,4).map(item=><EventCard key={item.id} event={item}/>)}</div></section>}</div>;
}
