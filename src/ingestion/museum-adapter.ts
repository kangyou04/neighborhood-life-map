import { sources } from "./sources";
import { readRecords,type RawRecord } from "./files";
import { baseFacility,field } from "./normalize";
import type { SourceAdapter,IngestionOptions } from "./adapters";
import { standardPages } from "./standard-api";
import { safeWebUrl } from "../lib/validation";
import { normalizePhone } from "../lib/actions";
import { classifyFees } from "../lib/fees";
export class MuseumArtAdapter implements SourceAdapter {
  source=sources.museum;
  async *fetch(options:IngestionOptions){if(options.file){yield await readRecords(options.file);return;}yield* standardPages("https://api.data.go.kr/openapi/tn_pubr_public_museum_artgr_info_api","schemas/museum.json",options.fetchFn);}
  normalize(raw:RawRecord,options:IngestionOptions){
    const name=field(raw,"시설명");const type=field(raw,"박물관미술관구분");
    // Actual fcltyType is ownership (국립/공립/사립/대학), not museum-vs-art.
    const namedArt=!!name?.includes("미술관"),namedMuseum=!!name?.includes("박물관");
    const category=type==="미술관"?"ART_MUSEUM":type==="박물관"?"MUSEUM":namedArt&&!namedMuseum?"ART_MUSEUM":namedMuseum&&!namedArt?"MUSEUM":"CULTURAL_FACILITY";
    const f=baseFacility(raw,this.source,category,name,null,options.referenceDate||null);
    f.subcategory=type;f.attributes={kind_basis:["박물관","미술관"].includes(type||"")?"source_type":category!=="CULTURAL_FACILITY"?"explicit_official_name":"unconfirmed",ownership:type};
    for(const key of ["어른관람료","청소년관람료","어린이관람료","관람료기타정보","박물관미술관소개","교통안내정보","편의시설정보"]) {const value=field(raw,key);if(value!==null)f.attributes[key]=value;}
    f.fee_status=classifyFees([field(raw,"어른관람료"),field(raw,"청소년관람료"),field(raw,"어린이관람료")],field(raw,"관람료기타정보"));
    f.is_free=f.fee_status==="FREE"?true:f.fee_status==="PAID"?false:null;
    f.fee_text=["어른관람료","청소년관람료","어린이관람료","관람료기타정보"].map(k=>field(raw,k)!==null?`${k}: ${field(raw,k)}`:null).filter(Boolean).join(" · ")||null;
    const hours=(a:string,b:string)=>[field(raw,a),field(raw,b)].filter(Boolean).join(" – ")||null;
    f.weekday_hours=hours("평일관람시작시각","평일관람종료시각");f.weekend_hours=hours("공휴일관람시작시각","공휴일관람종료시각");f.closed_days=field(raw,"휴관정보");
    f.management_agency=field(raw,"운영기관명","관리기관명");
    f.homepage_url=safeWebUrl(field(raw,"운영홈페이지"));f.phone=normalizePhone(field(raw,"운영기관전화번호","관리기관전화번호"))?.display??null;return f;
  }
}
