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
  let facility;try{facility=await getDiscoveryFacility(id);}catch{return <div className="page-shell"><h1>시설 정보를 불러오지 못했습니다</h1><p>공식 데이터가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해 주세요.</p><Link href="/map">지도로 돌아가기</Link></div>;}
  if(!facility)notFound();
  return <div className="page-shell"><nav className="breadcrumb"><Link href={`/map?categories=${categoryByValue(facility.category)?.key}`}>지도로 돌아가기</Link></nav><span className="section-kicker">{categoryByValue(facility.category)?.label}</span><h1>{facility.name}</h1>{addressOf(facility)&&<p>{addressOf(facility)}</p>}<FacilityActions facility={facility} detail={false}/><div className="place-facts-grid"><FacilityFacts facility={facility}/></div><div style={{height:340,marginTop:20}}><MapView facilities={[facility]} interactive={false}/></div><section className="source-box"><h2>데이터 출처</h2><p>{facility.source_name}</p><p>조회·자료 확인 시각: {new Date(facility.last_synced_at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</p>{facility.source_reference_date&&<p>원본 기준일: {facility.source_reference_date}</p>}<a href={facility.source_url} target="_blank" rel="noopener noreferrer">공식 안내 확인 ↗</a></section></div>;
}
