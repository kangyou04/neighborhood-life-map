import { Text } from "@/components/language";
import Link from "next/link";
import { eventStatus } from "@/lib/event-dates";
import { exhibitionPath,exhibitionFacility,feeLabels,type Exhibition } from "@/lib/event-types";
import { FacilityActions } from "./facility-actions";
const labels={UPCOMING:"예정",ONGOING:"진행 중",ENDED:"종료",UNKNOWN:"기간 미확인"};
export function EventCard({event:e}:{event:Exhibition}){return <article className="facility-card"><div><h3><Link href={exhibitionPath(e)}>{e.title}</Link></h3><p><Text>{labels[eventStatus(e.start_date,e.end_date)]}</Text> · <Text>{feeLabels[e.fee_status]}</Text></p><p><Text>{e.start_date||"시작일 미제공"}</Text> ~ <Text>{e.end_date||"종료일 미제공"}</Text></p>{e.venue_name&&<p>{e.venue_name}</p>}{e.road_address&&<p>{e.road_address}</p>}<FacilityActions facility={exhibitionFacility(e)} detail={false} websiteLabel="공식정보"/><Link href={exhibitionPath(e)}><Text>{"상세정보 →"}</Text></Link><p className="facility-meta">데이터 기준일 {e.source_reference_date||"미제공"}</p></div>{e.distance_m!=null&&<span className="distance">{Math.round(e.distance_m)}m</span>}</article>;}
