"use client";
import { subwayLineColor } from "@/lib/subway";
import { subwayLineName } from "@/lib/subway-i18n";
import { Text,useLanguage } from "@/components/language";
import type { Facility } from "@/lib/types";
import { feeLabels } from "@/lib/event-types";
export function FacilityFacts({facility:f,compact=false,summary=false}:{facility:Facility;compact?:boolean;summary?:boolean}){
  const {language}=useLanguage();
  const feeLabel=feeLabels[f.fee_status];
  const feeParts=(f.fee_text||"").split(/\s*·\s*/);
  while(feeParts[0]===feeLabel)feeParts.shift();
  const feeDescription=feeParts.join(" · ");
  const keys=summary?(f.category==="SUBWAY_STATION"?["노선"]:f.category==="BIKE"?["대여 가능 자전거","조회 시각"]:f.category==="PERFORMANCE"?["공연기간"]:f.category==="CHILDCARE"?["운영상태"]:[]):f.category==="SUBWAY_STATION"?["노선"]:f.source_id==="exhibition"||f.source_id.startsWith("discovery-")?Object.keys(f.attributes):f.category==="CHILDCARE"?compact?["설립유형","운영상태","정원","현원","통학차량"]:Object.keys(f.attributes):compact?f.category==="POLICE"?["좌표출처"]:[]:Object.keys(f.attributes).filter(k=>!["kind_basis","어른관람료","청소년관람료","어린이관람료","관람료기타정보"].includes(k));
  return <>{(f.coordinate_quality==="SUSPECT"||f.coordinate_quality==="INVALID")&&<p className="notice"><Text>위치 재검토 중 · 지도에 표시하지 않습니다.</Text></p>}{f.coordinate_source==="TRANSFORMED"&&f.coordinate_quality==="UNKNOWN"&&<p className="facility-meta"><Text>추정 변환 좌표 · 공식 좌표계 확인 전, 실제 위치가 다를 수 있습니다.</Text></p>}{compact&&!summary&&f.management_agency&&<p><Text>관리기관</Text>: {f.management_agency}</p>}{compact&&f.weekday_hours&&<p><Text>평일</Text>: {f.weekday_hours}</p>}{compact&&f.closed_days&&<p><Text>휴무</Text>: {f.closed_days}</p>}{compact&&!["SHADE","SNOW_BOX"].includes(f.category)&&!f.weekday_hours&&!f.weekend_hours&&<p className="facility-meta"><Text>운영시간 미제공 · 방문 전 확인해 주세요.</Text></p>}{compact&&["MUSEUM","ART_MUSEUM","CULTURAL_FACILITY","PUBLIC_FACILITY","PARKING","RENTAL_SPACE","PERFORMANCE"].includes(f.category)&&<p className="facility-fee"><Text>{feeLabel}</Text>{feeDescription&&<span className="facility-fee-description">{feeDescription}</span>}</p>}{keys.filter(key=>!["좌표처리","좌표원본URL","종료일"].includes(key)).map(key=>{const value=f.attributes[key];return typeof value==="string"||typeof value==="number"?<p key={key}><Text>{key==="ownership"?"설립구분":key}</Text>: {f.category==="SUBWAY_STATION"&&key==="노선"?<span className="subway-line-label" style={{borderColor:subwayLineColor(String(value))}}>{subwayLineName(language,String(value),null)}</span>:String(value)}</p>:null;})}</>;
}
