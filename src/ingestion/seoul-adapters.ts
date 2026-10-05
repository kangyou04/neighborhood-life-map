import { ChildcareAdapter } from "./childcare-adapter";
import { ExhibitionAdapter } from "./exhibition-adapter";
import { readRecords,type RawRecord } from "./files";
import { sources } from "./sources";
import { baseFacility,field,coordinates,stableId } from "./normalize";
import { classifyFees } from "../lib/fees";
import { normalizePhone } from "../lib/actions";
import { safeWebUrl } from "../lib/validation";
import { seoulPages,type IngestionOptions,type SourceAdapter } from "./adapters";

async function* seoulFetch(options:IngestionOptions,service:string){
  if(options.file){yield await readRecords(options.file);return;}
  const key=process.env.SEOUL_OPEN_DATA_API_KEY,base=process.env.SEOUL_API_BASE_URL;
  if(!key||!base)throw new Error("Provide an official Seoul export or a verified HTTPS Seoul API endpoint");
  yield* seoulPages(base,key,service,options.fetchFn);
}
function lower(raw:RawRecord){return Object.fromEntries(Object.entries(raw).map(([k,v])=>[k.toLowerCase(),v]));}
export class SeoulChildcareAdapter extends ChildcareAdapter {
  source=sources["seoul-childcare"];
  async *fetch(options:IngestionOptions){yield* seoulFetch(options,"ChildCareInfo");}
  normalize(raw:RawRecord,options:IngestionOptions){
    const r=lower(raw);
    const f=super.normalize({...r,sidoname:"서울특별시",sigunguname:r.sigunname},options);
    f.attributes["제공서비스"]=field(r,"crspec");
    f.attributes["폐지일자"]=field(r,"crabldt");
    f.attributes["휴지시작일자"]=field(r,"crpausebegindt");
    f.attributes["휴지종료일자"]=field(r,"crpauseenddt");
    f.raw_data=raw;return f;
  }
}
export class SeoulCultureAdapter implements SourceAdapter {
  source=sources["seoul-culture"];
  async *fetch(options:IngestionOptions){yield* seoulFetch(options,"culturalSpaceInfo");}
  normalize(raw:RawRecord,options:IngestionOptions){
    const r=lower(raw),kind=field(r,"subjcode");
    // The provider documents X_COORD as latitude and Y_COORD as longitude.
    const f=baseFacility({...r,시도:"서울특별시",시군구:r.gngu,주소:r.addr,위도:r.x_coord,경도:r.y_coord,전화번호:r.phne,홈페이지:r.homepage,휴관일:r.closeday},this.source,kind==="박물관/기념관"?"MUSEUM":kind==="미술관/갤러리"?"ART_MUSEUM":"CULTURAL_FACILITY",field(r,"fac_name"),field(r,"num"),options.referenceDate||null);
    f.subcategory=kind;f.weekday_hours=field(r,"openhour");f.fee_text=field(r,"entr_fee");
    f.fee_status=classifyFees([field(r,"entrfree")],f.fee_text);
    f.is_free=f.fee_status==="FREE"?true:f.fee_status==="PAID"?false:null;
    f.raw_data=raw;return f;
  }
}
export class SeoulExhibitionAdapter extends ExhibitionAdapter {
  source=sources["seoul-exhibition"];
  async *fetch(options:IngestionOptions){
    for await(const batch of seoulFetch(options,"culturalEventInfo"))yield batch.filter(r=>field(lower(r),"codename")==="전시/미술");
  }
  normalize(raw:RawRecord,options:IngestionOptions){
    const r=lower(raw),url=safeWebUrl(field(r,"hmpg_addr"));
    const local=url?new URL(url).searchParams.get("cultcode"):null;
    const fallback=[field(r,"title"),field(r,"date"),field(r,"place")].join("|");
    const event=super.normalize({TITLE:r.title,LOCAL_ID:local||stableId(fallback),PERIOD:r.date,CHARGE:r.is_free,EVENT_SITE:r.place,DESCRIPTION:r.program,EVENT_PERIOD:r.pro_time,URL:url,IMAGE_OBJECT:r.main_img,CONTRIBUTOR:r.org_name},options);
    const point=coordinates({위도:r.lat,경도:r.lot});
    const result={...event,latitude:point.latitude,longitude:point.longitude};
    result.phone=normalizePhone(field(r,"inquiry"))?.display??null;
    result.fee_text=field(r,"use_fee");
    result.fee_status=classifyFees([field(r,"is_free")],result.fee_text);
    result.is_free=result.fee_status==="FREE"?true:result.fee_status==="PAID"?false:null;
    result.raw_data=raw;
    return result;
  }
}
