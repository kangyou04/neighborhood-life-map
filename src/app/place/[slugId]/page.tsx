import {normalizePhone} from "@/lib/actions";
import {siteUrl} from "@/lib/site-url";
import {headers} from "next/headers";
import {safeWebUrl} from "@/lib/validation";
import { Text } from "@/components/language";
import { FacilityFacts } from "@/components/facility-facts";
import { searchEvents } from "@/services/events";
import { EventCard } from "@/components/event-card";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound,permanentRedirect } from "next/navigation";
import { getFacility,searchFacilities } from "@/services/facilities";
import { addressOf,placePath } from "@/lib/types";
import { categoryByValue } from "@/lib/categories";
import { FacilityActions } from "@/components/facility-actions";
import { FacilityCard } from "@/components/facility-card";
import { MapView } from "@/components/map-view";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slugId:string}>}):Promise<Metadata> {
  const f=await getFacility((await params).slugId);if(!f)notFound();
  const description=`${f.name}의 ${[addressOf(f),categoryByValue(f.category)?.label].filter(Boolean).join(", ")} 정보를 확인하세요. 데이터 출처와 기준일을 함께 제공합니다.`;
  return {title:`${f.name} ${normalizePhone(f.phone)?"전화번호·":""}주소·길찾기`,description,robots:{index:!!addressOf(f)&&!["SUSPECT","INVALID"].includes(f.coordinate_quality||"")&&!(f.category==="CHILDCARE"&&f.attributes["운영상태"]==="폐지"),follow:true},alternates:{canonical:placePath(f)},openGraph:{title:f.name,description,url:placePath(f)}};
}
export default async function PlacePage({params}:{params:Promise<{slugId:string}>}) {
  const {slugId}=await params;const f=await getFacility(slugId);if(!f)notFound();if(placePath(f)!==`/place/${slugId}`)permanentRedirect(placePath(f));
  const c=categoryByValue(f.category);const events=await searchEvents({q:"",page:1,period:"current"},undefined,f.id);
  const fields=[["주소",addressOf(f)],["무료 여부",f.is_free===true?"무료":f.is_free===false?"유료":null],["요금 정보",f.fee_text],["평일 운영",f.weekday_hours],["주말 운영",f.weekend_hours],["휴관일",f.closed_days],["관리기관",f.management_agency]].filter(([,v])=>v);
  const nearby=f.latitude!==null&&f.longitude!==null?await searchFacilities({category:c?.key,lat:f.latitude,lng:f.longitude,radius:3000}):null;
  const crumbs={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"우생지",item:siteUrl()},{"@type":"ListItem",position:2,name:f.name,item:new URL(placePath(f),siteUrl()).href}]};
  const place={"@context":"https://schema.org","@type":({POLICE:"PoliceStation",FIRE_STATION:"FireStation",FIRE_119:"FireStation",MUSEUM:"Museum"} as Record<string,string>)[f.category]||"Place",name:f.name,url:new URL(placePath(f),siteUrl()).href,...(addressOf(f)?{address:addressOf(f)}:{}),...(normalizePhone(f.phone)?{telephone:normalizePhone(f.phone)!.display}:{}),...(f.latitude!==null&&f.longitude!==null&&!["INVALID","SUSPECT"].includes(f.coordinate_quality||"")?{geo:{"@type":"GeoCoordinates",latitude:f.latitude,longitude:f.longitude}}:{})};
  return <div className="page-shell facility-detail"><script nonce={(await headers()).get("x-nonce")||undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify([crumbs,place]).replace(/</g,"\\u003c")}}/><nav className="breadcrumb"><Link href="/"><Text>{"홈"}</Text></Link> / {f.region_id&&<><Link href={`/region/${f.region_id}`}>{f.eup_myeon_dong||f.sigungu||f.sido}</Link> / </>}{f.name}</nav><span className="section-kicker"><Text>{c?.label||"시설"}</Text></span><h1>{f.name}</h1><FacilityActions facility={f} detail={false}/><section className="detail-section" aria-labelledby="facility-info"><h2 id="facility-info"><Text>시설 정보</Text></h2><div className="place-facts-grid"><FacilityFacts facility={f}/></div></section>{events.total>0&&<section id="exhibitions"><h2><Text>{`현재 전시 ${events.total}개`}</Text></h2><div className="facility-list region-facility-grid">{events.events.map(e=><EventCard key={e.id} event={e}/>)}</div></section>}<section className="detail-section" aria-labelledby="facility-location"><h2 id="facility-location"><Text>위치·이용 정보</Text></h2><div className="detail-grid place-detail-grid"><dl className="detail-fields">{fields.map(([k,v])=><div key={k} className="detail-row"><dt><Text>{k!}</Text></dt><dd><Text>{v!}</Text></dd></div>)}</dl>{f.latitude!==null?<MapView facilities={[f]} interactive={false}/>:<div className="empty-state"><h2><Text>{"지도 위치 확인 중"}</Text></h2><p><Text>{"제공된 주소는 저장되어 있습니다. 길찾기에서 주소를 확인할 수 있어요."}</Text></p></div>}</div></section><section className="source-box"><h2><Text>{"데이터 출처"}</Text></h2><p><Text>제공 데이터:</Text> {f.source_name}</p>{f.management_agency&&<p><Text>관리기관:</Text> {f.management_agency}</p>}<p><Text>기준일:</Text> {f.source_reference_date?.slice(0,10)||<Text>제공되지 않음</Text>}</p><p><Text>마지막 동기화:</Text> {new Date(f.last_synced_at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</p>{f.source_license&&<p><Text>이용조건:</Text> {f.source_license}</p>}<a href={safeWebUrl(f.source_url)||undefined} target="_blank" rel="noopener noreferrer"><Text>{"공식 출처 확인 ↗"}</Text></a></section>{f.region_id&&<div className="region-links"><Link prefetch={true} href={`/region/${f.region_id}`}><Text>{"이 동네 생활지도"}</Text></Link>{c&&<Link prefetch={true} href={`/region/${f.region_id}/${c.key}`}><Text>이 동네</Text> <Text>{c.label}</Text></Link>}{["MUSEUM","ART_MUSEUM","CULTURAL_FACILITY"].includes(f.category)&&<Link prefetch={true} href={`/region/${f.region_id}/culture`}><Text>{"이 동네 문화시설"}</Text></Link>}{f.category==="MUSEUM"&&f.fee_status==="FREE"&&<Link prefetch={true} href={`/region/${f.region_id}/free-museum`}><Text>{"이 동네 무료 박물관"}</Text></Link>}</div>}{nearby&&nearby.facilities.some(item=>item.id!==f.id)&&<section><h2><Text>주변</Text> <Text>{c?.label||"시설"}</Text> <Text>시설</Text></h2><div className="facility-list region-facility-grid">{nearby.facilities.filter(item=>item.id!==f.id).slice(0,4).map(item=><FacilityCard key={item.id} facility={item}/>)}</div></section>}</div>;
}
