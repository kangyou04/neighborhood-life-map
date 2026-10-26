import {Text} from "@/components/language";
import {notFound} from "next/navigation";
import Link from "next/link";
import {getDiscoveryFacility} from "@/services/discovery";
import {categoryByValue} from "@/lib/categories";
import {addressOf} from "@/lib/types";
import {FacilityActions} from "@/components/facility-actions";
import {FacilityFacts} from "@/components/facility-facts";
import {MapView} from "@/components/map-view";
export const dynamic="force-dynamic";
export const metadata={title:"생활 편의시설 상세정보",robots:{index:false,follow:true}};
export default async function DiscoveryPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  let facility;try{facility=await getDiscoveryFacility(id);}catch{return <div className="page-shell facility-detail"><h1>시설 정보를 불러오지 못했습니다</h1><p>공식 데이터가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해 주세요.</p><Link href="/map">지도로 돌아가기</Link></div>;}
  if(!facility)notFound();
  const visiting=[["평일 운영",facility.weekday_hours],["주말 운영",facility.weekend_hours],["휴관일",facility.closed_days],["요금 정보",facility.fee_text]].filter(([,value])=>value);
  return <div className="page-shell facility-detail"><nav className="breadcrumb"><Link href={`/map?categories=${categoryByValue(facility.category)?.key}`}>지도로 돌아가기</Link></nav><span className="section-kicker">{categoryByValue(facility.category)?.label}</span><h1>{facility.name}</h1>{addressOf(facility)&&<p>{addressOf(facility)}</p>}<FacilityActions facility={facility} detail={false}/><div className="detail-grid discovery-detail-grid"><section className="detail-section" aria-labelledby="facility-info"><h2 id="facility-info"><Text>시설 정보</Text></h2>{visiting.length>0&&<dl className="detail-fields">{visiting.map(([label,value])=><div className="detail-row" key={label}><dt><Text>{label!}</Text></dt><dd>{value}</dd></div>)}</dl>}<div className="place-facts-grid"><FacilityFacts facility={facility}/></div></section><section className="detail-section detail-location" aria-labelledby="facility-location"><h2 id="facility-location"><Text>위치</Text></h2><div className="detail-map"><MapView facilities={[facility]} interactive={false}/></div></section></div><section className="source-box"><h2>데이터 출처</h2><p>{facility.source_name}</p><p>조회·자료 확인 시각: {new Date(facility.last_synced_at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</p>{facility.source_reference_date&&<p>원본 기준일: {facility.source_reference_date}</p>}<a href={facility.source_url} target="_blank" rel="noopener noreferrer">공식 안내 확인 ↗</a></section></div>;
}
