import {categoryByKey,parseSearch} from "./categories";
import type {Facility} from "./types";
import {safeWebUrl} from "./validation";
import type {SearchInput} from "./validation";
export const discoveryKeys=["restroom","parking","bike","rental","performance"] as const;
export type DiscoveryKey=typeof discoveryKeys[number];
export const isDiscoveryKey=(key:string|undefined):key is DiscoveryKey=>discoveryKeys.some(k=>k===key);
export function discoverySelection(input:Pick<SearchInput,"q"|"category"|"categories">){
  const keys=input.categories?.split(",")||[parseSearch(input.q,input.category).category?.key||""];
  return keys.filter(isDiscoveryKey);
}
export function clean(value:unknown):string {return String(value??"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/\|/g," · ").replace(/\s+/g," ").trim().replace(/ ·$/g,"");}
export function coordinates(lat:unknown,lng:unknown):{latitude:number;longitude:number}|null {
  if(lat===null||lat===undefined||lat===""||lng===null||lng===undefined||lng==="")return null;
  const latitude=Number(lat),longitude=Number(lng);
  return Number.isFinite(latitude)&&Number.isFinite(longitude)&&latitude>=33&&latitude<=39&&longitude>=124&&longitude<=132?{latitude,longitude}:null;
}
export function distanceMeters(a:number,b:number,c:number,d:number){const rad=Math.PI/180,x=Math.sin((c-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2;return 6371000*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));}
export function discoveryFacility(key:DiscoveryKey,id:string,name:unknown,lat:unknown,lng:unknown,fields:Partial<Facility>={}):Facility|null {
  const point=coordinates(lat,lng),label=clean(name);if(!point||!label||!id)return null;
  const token=Buffer.from(JSON.stringify([key,id,point.latitude,point.longitude])).toString("base64url");
  const now=new Date().toISOString();
  return {id:`discovery-${token}`,slug:id,source_id:`discovery-${key}`,category:categoryByKey(key)!.category,name:label,subcategory:null,
    region_id:null,sido:null,sigungu:null,eup_myeon_dong:null,road_address:null,jibun_address:null,address_detail:null,
    ...point,coordinate_status:"provided",coordinate_source:"OFFICIAL",coordinate_quality:"NORMAL",phone:null,
    is_free:null,fee_text:null,fee_status:"UNKNOWN",attributes:{},weekday_hours:null,weekend_hours:null,closed_days:null,
    homepage_url:null,reservation_url:null,management_agency:null,source_name:"",source_url:"",source_license:null,
    source_reference_date:null,last_synced_at:now,updated_at:now,...fields};
}
export function filterDiscovery(rows:Facility[],input:SearchInput){
  const terms=parseSearch(input.q,input.category).terms;
  const bounds=(input.bbox||input.viewport)?.split(",").map(Number);
  return rows.filter(f=>{
    if(f.latitude===null||f.longitude===null)return false;
    if(bounds&&(f.longitude<bounds[0]||f.longitude>bounds[2]||f.latitude<bounds[1]||f.latitude>bounds[3]))return false;
    if((input.free||parseSearch(input.q,input.category).freeOnly)&&f.fee_status!=="FREE")return false;
    if(!terms.every(term=>`${f.name} ${f.sido||""} ${f.sigungu||""} ${f.road_address||""} ${f.jibun_address||""}`.replaceAll("서울특별시","서울").includes(term.replaceAll("서울특별시","서울"))))return false;
    if(input.lat!==undefined&&input.lng!==undefined){f.distance_m=distanceMeters(input.lat,input.lng,f.latitude,f.longitude);if(f.distance_m>(input.radius||1000))return false;}
    return true;
  }).sort((a,b)=>(a.distance_m??0)-(b.distance_m??0)||a.name.localeCompare(b.name,"ko"));
}
export function restroomFacility(row:Record<string,unknown>,checkedAt:string){
  return discoveryFacility("restroom",String(row.objectid||""),row.conts_name,row.coord_y,row.coord_x,{
    sido:"서울특별시",sigungu:clean(row.gu_name),road_address:clean(row.addr_new)||null,jibun_address:clean(row.addr_old)||null,
    phone:clean(row.tel_no)||null,weekday_hours:clean(row.value_02)||null,source_name:"서울시 공중화장실 위치정보",
    source_url:"https://data.seoul.go.kr/dataList/OA-22586/S/1/datasetView.do",source_license:"공공누리 제1유형: 출처표시",
    last_synced_at:checkedAt,updated_at:checkedAt,
    attributes:{"유형":clean(row.value_01),"장애인화장실":clean(row.value_05)||"원본 미제공","편의시설":clean(row.value_06)||"원본 미제공","안내표지":clean(row.value_07)||"원본 미제공"},
  });
}
export function parkingFacility(row:Record<string,unknown>,checkedAt:string){
  const weekday=row.weekday as {open?:string;close?:string}|undefined;
  return discoveryFacility("parking",String(row.id||""),row.name,row.latitude,row.longitude,{
    road_address:clean(row.roadAddress||row.address)||null,phone:clean(row.phone)||null,management_agency:clean(row.managementAgency)||null,
    weekday_hours:weekday?.open&&weekday.close?`${weekday.open}~${weekday.close}`:null,
    is_free:row.feeInfo==="무료"?true:row.feeInfo==="유료"?false:null,fee_status:row.feeInfo==="무료"?"FREE":row.feeInfo==="유료"?"PAID":"UNKNOWN",
    fee_text:clean(row.feeInfo)||null,source_name:"전국주차장정보표준데이터",source_url:"https://www.data.go.kr/data/15012896/standard.do",
    source_reference_date:clean(row.referenceDate)||null,last_synced_at:checkedAt,updated_at:checkedAt,
    attributes:{"주차구획수":clean(row.capacity),"기본요금":row.basicCharge===null||row.basicCharge===undefined?"미제공":`${row.basicTime}분 ${row.basicCharge}원`,"추가요금":row.additionalUnitCharge===null||row.additionalUnitCharge===undefined?"미제공":`${row.additionalUnitTime}분 ${row.additionalUnitCharge}원`,"빈자리":"실시간 잔여면 정보 미제공"},
  });
}
export function bikeFacility(row:Record<string,unknown>,checkedAt:string){
  const bikes=Number(row.available_bikes),docks=Number(row.empty_docks);
  if(!Number.isInteger(bikes)||bikes<0||!Number.isInteger(docks)||docks<0)return null;
  return discoveryFacility("bike",String(row.station_id||""),row.station_name,row.latitude,row.longitude,{
    sido:"서울특별시",source_name:"서울시 따릉이 실시간 대여정보",source_url:"https://www.bikeseoul.com/",
    homepage_url:"https://www.bikeseoul.com/",last_synced_at:checkedAt,updated_at:checkedAt,
    attributes:{"대여 가능 자전거":`${bikes}대`,"빈 거치대(계산값)":`${docks}개`,"조회 시각":new Date(checkedAt).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})},
  });
}
export function rentalFacility(row:Record<string,unknown>,checkedAt:string){
  if(row.freeYnNm!=="Y"||!String(row.rsrcClsCd||"").startsWith("01"))return null;
  const id=clean(row.rsrcNo);if(!/^[A-Za-z0-9]+$/.test(id))return null;
  const path=String(row.rsrcDcd)==="CPS001.001"?"UprResrcGym":"UprResrcFacl";
  const url=`https://www.eshare.go.kr/UserPortal/Upv/${path}/index.do?rsrc_no=${id}&rsrc_dcd=${encodeURIComponent(String(row.rsrcDcd))}`;
  return discoveryFacility("rental",id,row.rsrcNm,row.laVal,row.loVal,{
    road_address:clean(row.addr)||null,address_detail:clean(row.dtlAddr)||null,phone:clean(row.chrgrTel)||null,
    is_free:true,fee_status:"FREE",fee_text:"무료 · 이용대상·승인 조건은 공식 안내 확인",source_name:"행정안전부 공유누리",
    source_url:url,homepage_url:safeWebUrl(row.osdScrUrl)||url,reservation_url:safeWebUrl(row.osdScrUrl)||url,last_synced_at:checkedAt,updated_at:checkedAt,
    attributes:{"공간 종류":clean(row.rsrcDivNm),"예약 안내":"공식 사이트에서 이용조건과 예약 가능 시간을 확인하세요."},
  });
}

export function performanceFacility(show:Record<string,unknown>,venue:Record<string,unknown>,checkedAt:string){
  const id=String(show.mt20id||"");
  const relates=(show.relates as {relate?:{relateurl?:unknown}|{relateurl?:unknown}[]}|undefined)?.relate;
  const booking=Array.isArray(relates)?relates[0]?.relateurl:relates?.relateurl;
  return discoveryFacility("performance",id,show.prfnm,venue.la,venue.lo,{
    last_synced_at:checkedAt,updated_at:checkedAt,sido:"서울특별시",road_address:clean(venue.adres)||null,phone:clean(venue.telno)||null,
    weekday_hours:clean(show.dtguidance)||null,fee_text:clean(show.pcseguidance)||null,
    is_free:clean(show.pcseguidance)==="전석무료"||clean(show.pcseguidance)==="전석 무료"?true:null,
    fee_status:/^전석\s*무료$/.test(clean(show.pcseguidance))?"FREE":/\d[\d,]*원/.test(clean(show.pcseguidance))?"PAID":"UNKNOWN",
    source_name:"예술경영지원센터 KOPIS",source_url:`https://www.kopis.or.kr/por/db/pblprfr/pblprfrView.do?mt20Id=${id}`,
    homepage_url:`https://www.kopis.or.kr/por/db/pblprfr/pblprfrView.do?mt20Id=${id}`,
    reservation_url:safeWebUrl(booking),
    attributes:{"공연기간":`${clean(show.prfpdfrom)} ~ ${clean(show.prfpdto)}`,"공연장":clean(show.fcltynm),"장르":clean(show.genrenm),"관람연령":clean(show.prfage),"관람료":clean(show.pcseguidance)||"미제공","종료일":clean(show.prfpdto).replaceAll(".","-")},
  });
}
