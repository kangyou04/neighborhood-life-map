import { Text } from "@/components/language";
import { FacilityFacts } from "./facility-facts";
import Link from "next/link";
import { categoryByValue } from "@/lib/categories";
import { addressOf, placePath, type Facility } from "@/lib/types";
import { Icon } from "./icon";
import { FacilityActions } from "./facility-actions";
export function FacilityCard({facility:f,onNearby,summary=false}: {facility:Facility;summary?:boolean;onNearby?:(latitude:number,longitude:number,name:string)=>void}) {
  const category=categoryByValue(f.category);
  const hasFeeFacts=["MUSEUM","ART_MUSEUM","CULTURAL_FACILITY","PUBLIC_FACILITY","PARKING","RENTAL_SPACE","PERFORMANCE"].includes(f.category);
  return <article className="facility-card"><span className={`category-icon ${category?.color}`}><Icon name={category?.icon||"pin"} size={23}/></span><div><h3><Link href={placePath(f)}>{f.name}{f.category==="SUBWAY_STATION"&&typeof f.attributes["영문역명"]==="string"&&<span className="station-name-en"> {f.attributes["영문역명"]}</span>}</Link></h3><p className="facility-category"><Text>{f.source_id==="exhibition"?"전시":category?.label||"시설"}</Text>{f.is_free===true&&!hasFeeFacts&&!category?.label.startsWith("무료")?<> · <Text>무료</Text></>:null}</p>{addressOf(f)&&<p className="facility-address">{addressOf(f)}</p>}{(!summary||f.source_reference_date||f.coordinate_status==="pending")&&<p className="facility-meta"><Text>{f.source_reference_date?`기준일 ${f.source_reference_date.slice(0,10)}`:"기준일 미제공"}</Text> · <Text>{f.coordinate_status==="pending"?"좌표 확인 대기":"공공데이터"}</Text></p>}<FacilityFacts facility={f} compact summary={summary}/><FacilityActions compact={summary} onNearby={onNearby} facility={f} websiteLabel={f.source_id==="exhibition"?"공식정보":"홈페이지"}/></div>{f.distance_m!=null&&<span className="distance">{Math.round(f.distance_m).toLocaleString()}m</span>}</article>;
}
