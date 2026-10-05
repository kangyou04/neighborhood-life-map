import {safeWebUrl} from "@/lib/validation";
import {siteUrl} from "@/lib/site-url";
import {headers} from "next/headers";
import {categoryByValue} from "@/lib/categories";
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {getSubwayStation} from '@/services/subway';
import {getFacility,searchFacilities,nearbyCategoryCounts} from '@/services/facilities';
import {FacilityActions} from '@/components/facility-actions';
import {FacilityCard} from '@/components/facility-card';
import {MapView} from '@/components/map-view';
import {Text} from '@/components/language';
import {SubwayRealtime,RecentSubway} from '@/components/subway-realtime';
import {lineColors} from '@/lib/subway';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const s=await getSubwayStation((await params).id);if(!s)notFound();return {title:`${s.name_ko} · ${s.name_en||''} 지하철역 안내`,description:`${s.name_ko.replace(/역$/,"")}역의 공식 노선·위치와 주변 공공시설을 확인하세요.`,openGraph:{title:`${s.name_ko} 지하철역 안내`,description:`공식 노선·위치와 주변 공공시설 안내`,url:`/subway/${s.id}`},alternates:{canonical:`/subway/${s.id}`,languages:s.name_en?{ko:`/subway/${s.id}`,en:`/en/subway/${s.id}`}:undefined}};}
export default async function SubwayPage({params}:{params:Promise<{id:string}>}){
 const s=await getSubwayStation((await params).id);if(!s)notFound();const f=await getFacility(s.facility_id);if(!f)notFound();
 const counts=await nearbyCategoryCounts(s.latitude,s.longitude);
 const nearby=await searchFacilities({q:'',page:1,lat:s.latitude,lng:s.longitude,radius:500},undefined,60);
 const crumbs={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"우리동네 생활지도",item:siteUrl()},{"@type":"ListItem",position:2,name:s.name_ko,item:new URL(`/subway/${s.id}`,siteUrl()).href}]};
 return <div className="page-shell"><script nonce={(await headers()).get("x-nonce")||undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(crumbs).replace(/</g,"\\u003c")}}/><nav className="breadcrumb"><Link href="/map?categories=subway"><Text>지하철</Text></Link> / {s.name_ko}</nav>{s.name_en&&<Link href={`/en/subway/${s.id}`}>English station guide</Link>}<h1>🚇 {s.name_en||s.name_ko}<br/><small>{s.name_ko}</small></h1><div className="chips">{s.lines.map(l=><span className="chip" key={l.id} style={{borderLeft:`5px solid ${lineColors[l.id]||'#69757c'}`}}>{l.name_ko} {l.name_en&&`· ${l.name_en}`} {l.external_code&&`(${l.external_code})`}</span>)}</div><p>{f.sido} {f.sigungu} {f.eup_myeon_dong}</p><FacilityActions facility={f} detail={false}/><div style={{height:300}}><MapView facilities={[f]} interactive={false}/></div><SubwayRealtime stationId={s.id} lines={s.lines}/><h2><Text>역 주변 보기</Text> · 500m</h2><div className="chips">{counts.map(row=><Link className="chip" key={row.category} href={`/map?lat=${s.latitude}&lng=${s.longitude}&radius=500&categories=${categoryByValue(row.category)?.key||"culture"}`}><Text>{categoryByValue(row.category)?.label||row.category}</Text> {row.total}</Link>)}</div><div className="facility-list">{nearby.facilities.filter(p=>p.category!=='SUBWAY_STATION').map(p=><FacilityCard key={p.id} facility={p}/>)}</div><p className="notice"><Text>첫차·막차 정보 미제공</Text></p><section className="source-box"><h2><Text>공식 데이터 출처</Text></h2><a href={safeWebUrl(s.source_url)||undefined} target="_blank" rel="noopener noreferrer">{s.source_name}</a><p><Text>데이터 기준일:</Text> {s.source_reference_date||'미제공'}</p><p><Text>마지막 동기화:</Text> {s.last_synced_at}</p><a href="https://data.seoul.go.kr/dataList/OA-15442/S/1/datasetView.do">서울교통공사 공식 다국어 역명</a></section><RecentSubway station={{id:s.id,name_ko:s.name_ko,name_en:s.name_en}}/><section className="notice"><h2>한국의 긴급신고 번호 · Emergency numbers in Korea</h2><p><a href="tel:112">경찰 신고 112 · Police: 112</a></p><p><a href="tel:119">화재·구급 119 · Fire / Ambulance: 119</a></p></section></div>;
}
