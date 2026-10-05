import {boundedText} from "../lib/http-security";
import { shadeIdentity } from "./shade-identity";
import mapoContacts from "../../data/official/mapo-contacts.json";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { readRecords, type RawRecord } from "./files";
import { baseFacility, field, type NormalizedFacility } from "./normalize";
import { sources, type Source, type SourceKey } from "./sources";
import { ChildcareAdapter } from "./childcare-adapter";
import { MuseumArtAdapter } from "./museum-adapter";
import { SeoulChildcareAdapter,SeoulCultureAdapter } from "./seoul-adapters";
export interface IngestionOptions { file?: string; referenceDate?: string; fetchFn?: typeof fetch }
export interface SourceAdapter { source: Source; fetch(options: IngestionOptions): AsyncIterable<RawRecord[]>; normalize(record: RawRecord, options: IngestionOptions): NormalizedFacility }
async function getJson(url: URL, fetchFn: typeof fetch) {
  for (let attempt=0;attempt<3;attempt++) {
    try { const response=await fetchFn(url, { redirect:"error",signal:AbortSignal.timeout(20000) }); if (!response.ok) throw new Error("Provider HTTP request failed"); return JSON.parse(await boundedText(response,10000000)) as unknown; }
    catch { if (attempt===2) throw new Error("Provider request failed after 3 attempts; previous data is preserved"); }
  }
  throw new Error("Provider unavailable");
}
export async function* seoulPages(base: string, key: string, service: string, fetchFn: typeof fetch=fetch): AsyncIterable<RawRecord[]> {
  const origin=new URL(base);
  if (origin.protocol!=="https:" || origin.hostname!=="openapi.seoul.go.kr" || origin.username || origin.password || origin.port) throw new Error("Use a verified HTTPS Seoul endpoint; API keys are never sent over HTTP");
  const size=1000;
  for (let start=1;start<=1000000;start+=size) {
    const url=new URL(`${encodeURIComponent(key)}/json/${encodeURIComponent(service)}/${start}/${start+size-1}/`,origin.href.endsWith("/")?origin.href:`${origin.href}/`);
    const data=await getJson(url,fetchFn) as Record<string, unknown>;
    const envelope=data[service] as { list_total_count?:number; RESULT?:{CODE?:string}; row?:RawRecord[] }|undefined;
    const result=(data.RESULT as {CODE?:string}|undefined) ?? envelope?.RESULT;
    if (result?.CODE==="INFO-200") return;
    if (result?.CODE && result.CODE!=="INFO-000") throw new Error("Seoul API returned an error code");
    if (!envelope || !Array.isArray(envelope.row)) throw new Error("Seoul response schema changed");
    if (!envelope.row.length) return;
    yield envelope.row;
    if (typeof envelope.list_total_count==="number" && start+envelope.row.length-1>=envelope.list_total_count) return;
    if (envelope.row.length<size) return;
  }
  throw new Error("Seoul pagination limit exceeded");
}
abstract class FileAdapter implements SourceAdapter {
  abstract source: Source;
  async *fetch(options: IngestionOptions) { if (!options.file) throw new Error("This source requires its official CSV/XLSX/JSON file"); yield await readRecords(options.file); }
  abstract normalize(record: RawRecord, options: IngestionOptions): NormalizedFacility;
}
export class PublicFacilityAdapter extends FileAdapter {
  source=sources.public;
  async *fetch(options: IngestionOptions) {
    if (options.file) { yield* super.fetch(options); return; }
    const key=process.env.DATA_GO_KR_API_KEY;
    if (!key) throw new Error("DATA_GO_KR_API_KEY is required, or provide an official file");
    const mappingFile=process.env.PUBLIC_API_SCHEMA_FILE||"schemas/public.json";
    const mapping=z.record(z.string(),z.string()).parse(JSON.parse(await readFile(mappingFile,"utf8")));
    for (let page=1;page<=10000;page++) {
      const url=new URL("https://api.data.go.kr/openapi/tn_pubr_public_pblfclt_opn_info_api");
      url.search=new URLSearchParams({ serviceKey:key, pageNo:String(page), numOfRows:"1000", type:"json" }).toString();
      const data=await getJson(url,options.fetchFn||fetch) as {response?:{header?:{resultCode?:string};body?:{items?:RawRecord[]|{item:RawRecord[]};totalCount?:number}}};
      if (!data.response?.body || !["00","0"].includes(data.response.header?.resultCode||"")) throw new Error("Public facility API schema or result code changed");
      const items=data.response.body.items;
      const rows=Array.isArray(items)?items:items?.item;
      if (!Array.isArray(rows)) throw new Error("Public facility API items schema changed");
      if (!rows.length) return;
      yield rows.map(raw=>({...Object.fromEntries(Object.entries(mapping).map(([target,original])=>[target,raw[original]])),__original:raw}));
      if (rows.length<1000 || (data.response.body.totalCount!==undefined && page*1000>=data.response.body.totalCount)) return;
    }
    throw new Error("Public API pagination limit exceeded");
  }
  normalize(raw: RawRecord, options: IngestionOptions) {
    const f=baseFacility(raw,this.source,"PUBLIC_FACILITY",field(raw,"개방시설명"),null,options.referenceDate||null);
    const paid=field(raw,"유료사용여부");
    f.is_free=paid==="N"?true:paid==="Y"?false:null;
    f.fee_status=f.is_free===true?"FREE":f.is_free===false?"PAID":"UNKNOWN";
    f.fee_text=field(raw,"사용료");
    const hours=(a:string,b:string)=>[field(raw,a),field(raw,b)].filter(Boolean).join(" – ")||null;
    f.weekday_hours=hours("평일운영시작시각","평일운영종료시각");
    f.weekend_hours=hours("주말운영시작시각","주말운영종료시각");
    return f;
  }
}
export class PolicePoiAdapter extends FileAdapter {
  source: Source;
  constructor(file=false) { super(); this.source=file?sources["police-file"]:sources.police; }
  async *fetch(options: IngestionOptions) {
    if (options.file) { yield* super.fetch(options); return; }
    // LINK API requires its provider-specific contract; never guess its schema or endpoint.
    throw new Error("Police POI API contract is not verified. Use the official police CSV backup until a verified API contract is supplied.");
  }
  normalize(raw: RawRecord,options:IngestionOptions) {
    const f=baseFacility(raw,this.source,"POLICE",field(raw,"관서명","시설명"),null,options.referenceDate||null);
    const kind=field(raw,"구분");
    f.subcategory=kind==="경찰서"?"POLICE_STATION":kind==="지구대"?"POLICE_PRECINCT":kind==="파출소"?"POLICE_BOX":null;
    f.management_agency=field(raw,"시도청","시도경찰청"); return f;
  }
}
export class FireStationAdapter extends FileAdapter {
  source=sources.fire;
  normalize(raw:RawRecord,options:IngestionOptions) { const f=baseFacility(raw,this.source,"FIRE_STATION",field(raw,"소방서","소방서명"),null,options.referenceDate||null); f.management_agency=field(raw,"본부명","시도본부명"); return f; }
}
export class Fire119Adapter extends FileAdapter {
  source=sources["119"];
  normalize(raw:RawRecord,options:IngestionOptions) { const f=baseFacility(raw,this.source,"FIRE_119",field(raw,"119안전센터명"),null,options.referenceDate||null); f.management_agency=field(raw,"소방서명","소방서"); return f; }
}
export class SeoulShadeAdapter extends FileAdapter {
  source=sources.shade;
  normalize(raw:RawRecord,options:IngestionOptions) {
    const key=shadeIdentity(raw);
    // A label derived from the source's management number is explicit; the missing original name stays empty in raw_data.
    return baseFacility(raw,this.source,"SHADE",field(raw,"설치장소명") || (field(raw,"관리번호") ? `그늘막 ${field(raw,"관리번호")}` : null),key||null,options.referenceDate||null);
  }
}
export class SeoulSnowBoxAdapter extends FileAdapter {
  source=sources.snow;
  async *fetch(options:IngestionOptions) {
    if (options.file) { yield* super.fetch(options); return; }
    const key=process.env.SEOUL_OPEN_DATA_API_KEY, base=process.env.SEOUL_API_BASE_URL;
    if (!key || !base) throw new Error("Set SEOUL_OPEN_DATA_API_KEY and a verified HTTPS SEOUL_API_BASE_URL, or provide official JSON/CSV");
    yield* seoulPages(base,key,"viAdvBase",options.fetchFn);
  }
  normalize(raw:RawRecord,options:IngestionOptions) {
    const number=field(raw,"SBOX_NUM","제설함번호");
    if (!number) throw new Error("Snow box schema changed: SBOX_NUM missing");
    const f=baseFacility(raw,this.source,"SNOW_BOX",`제설함 ${number}`,`${field(raw,"MGC_NM","관리기관명")||""}|${number}`,options.referenceDate||null);
    // G2_XMIN/G2_YMIN are projected coordinates; do not pretend they are WGS84.
    f.address_detail=field(raw,"DETL_CN","위치상세정보");
    f.sido="서울특별시"; return f;
  }
}
export function adapterFor(key:SourceKey):SourceAdapter {
  if (["seoul-district-office","mapo-community-center","geumcheon-community-center","songpa-community-center"].includes(key)) return new AdministrativeFacilityAdapter(key);
  if(key==="seoul-childcare")return new SeoulChildcareAdapter();
  if(key==="seoul-culture")return new SeoulCultureAdapter();
  if(key==="seoul-exhibition")throw new Error("Use ingest:events --source seoul-exhibition");
  switch(key) { case "public":return new PublicFacilityAdapter(); case "police":return new PolicePoiAdapter(); case "police-file":return new PolicePoiAdapter(true); case "fire":return new FireStationAdapter(); case "119":return new Fire119Adapter(); case "shade":return new SeoulShadeAdapter(); case "snow":return new SeoulSnowBoxAdapter(); case "childcare":return new ChildcareAdapter();case "museum":return new MuseumArtAdapter();case "exhibition":throw new Error("Use npm run ingest:events for the separate events domain"); }
  throw new Error("Unsupported facility source");
}
export class AdministrativeFacilityAdapter extends FileAdapter {
  source:Source;
  constructor(key:SourceKey){super();this.source=sources[key];}
  normalize(raw:RawRecord,options:IngestionOptions){
    const district=this.source.id==="seoul-district-office";
    const name=field(raw,"시설명","동주민센터명","주민센터명");
    if(!name||!(district?/^[가-힣]+구청(?:,영등포 보건소)?$/:/[가-힣\d·]+동\s*(?:주민센터)?$/).test(name))throw new Error("Administrative facility name does not match its official category");
    const mapped={...raw,도로명주소:field(raw,"도로명주소","소재지"),데이터기준일자:field(raw,"데이터기준일자","기준일자")};
    if(this.source.id==="songpa-community-center"){
      // This specific official CSV reverses its 위도/경도 column values. Preserve the source row unchanged in raw_data.
      if(Number(raw.위도)<124||Number(raw.위도)>132||Number(raw.경도)<33||Number(raw.경도)>39.5)throw new Error("Songpa coordinate schema changed");
      Object.assign(mapped,{위도:raw.경도,경도:raw.위도});
    }
    const display=district?name:name.endsWith("주민센터")?name:`${name} 주민센터`;
    const f=baseFacility(mapped,this.source,district?"DISTRICT_OFFICE":"COMMUNITY_CENTER",display,district?name:null,options.referenceDate||null);
      f.raw_data=raw;f.management_agency=field(raw,"상위기관명")||this.source.provider;
      if(this.source.id==="mapo-community-center"){
        const contact=(mapoContacts as Record<string,{phone:string;weekday_hours:string;closed_days:string;homepage:string;verified_at:string}>)[display];
        if(contact){f.phone=contact.phone;f.weekday_hours=contact.weekday_hours;f.closed_days=contact.closed_days;f.homepage_url=contact.homepage;f.attributes["연락처 확인 출처"]=contact.homepage;f.attributes["연락처 확인일"]=contact.verified_at;}
      }
    if(this.source.id==="songpa-community-center")f.attributes["좌표 안내"]="공식 CSV의 뒤바뀐 위도·경도 열을 보정했습니다.";
    if(raw.좌표출처){f.attributes["좌표출처"]=raw.좌표출처;f.source_license=`${this.source.license} · 좌표: OpenStreetMap ODbL-1.0` as typeof f.source_license;}
    if(raw.주소확인출처)f.attributes["주소확인출처"]=raw.주소확인출처;
    return f;
  }
}
