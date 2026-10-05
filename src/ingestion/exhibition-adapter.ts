import {boundedText} from "../lib/http-security";
import { readRecords,type RawRecord } from "./files";
import { sources,type Source } from "./sources";
import { field,stableId,referenceDate } from "./normalize";
import { classifyFees } from "../lib/fees";
import { safeWebUrl } from "../lib/validation";
import { normalizePhone } from "../lib/actions";
import { parseXmlItems } from "./xml";
import type { IngestionOptions } from "./adapters";
function parsePeriod(value:string|null){
  if(!value)return {start:null,end:null};
  const matches=[...value.matchAll(/(\d{4})[.\-/]?(\d{2})[.\-/]?(\d{2})/g)].map(m=>referenceDate(`${m[1]}-${m[2]}-${m[3]}`));
  if(matches.length!==2||matches[0]!>matches[1]!)return {start:null,end:null};return {start:matches[0],end:matches[1]};
}
export class ExhibitionAdapter {
  source:Source=sources.exhibition;
  async *fetch(options:IngestionOptions){
    if(options.file){yield await readRecords(options.file);return;}
    const key=process.env.CULTURE_API_KEY;if(!key)throw new Error("CULTURE_API_KEY is required, or provide official exported JSON");
    for(let page=1;page<=10000;page++){
      const url=new URL("https://api.kcisa.kr/openapi/API_CCA_145/request");url.search=new URLSearchParams({serviceKey:key,numOfRows:"100",pageNo:String(page)}).toString();
      let response:Response;try{response=await (options.fetchFn||fetch)(url,{redirect:"error",signal:AbortSignal.timeout(20000)});}catch{throw new Error("Exhibition network request failed");}
      if(!response.ok)throw new Error("Exhibition provider HTTP request failed");
      const parsed=parseXmlItems(await boundedText(response,10000000));if(parsed.code&&!["00","0000","0"].includes(parsed.code))throw new Error("Exhibition provider returned an error code");
      if(!parsed.rows.length)return;yield parsed.rows;
      if(parsed.rows.length<100||(parsed.total!==null&&page*100>=parsed.total))return;
    }throw new Error("Exhibition pagination limit exceeded");
  }
  normalize(raw:RawRecord,options:IngestionOptions){
    const title=field(raw,"TITLE"),local=field(raw,"LOCAL_ID"),institution=field(raw,"CNTC_INSTT_NM");if(!title||!local)throw new Error("Exhibition requires TITLE and LOCAL_ID");
    const key=`${institution||""}|${local}`;const period=parsePeriod(field(raw,"PERIOD"));const fee=field(raw,"CHARGE");const status=classifyFees([fee]);
    const collected=field(raw,"COLLECTED_DATE");const date=collected?.match(/\d{4}-\d{2}-\d{2}/)?.[0]||options.referenceDate||null;
    return {id:stableId(`${this.source.id}:${key}`),source_id:this.source.id,source_record_id:key,event_type:"EXHIBITION",title,slug:"exhibition",facility_id:null as string|null,region_id:null as string|null,
      venue_name:field(raw,"EVENT_SITE"),description:field(raw,"DESCRIPTION"),start_date:period.start,end_date:period.end,start_time:field(raw,"EVENT_PERIOD"),end_time:null,
      is_free:status==="FREE"?true:status==="PAID"?false:null,fee_status:status,fee_text:fee,reservation_required:null,
      road_address:null as string|null,jibun_address:null,latitude:null as number|null,longitude:null as number|null,
      phone:normalizePhone(field(raw,"CONTACT_POINT"))?.display??null,official_url:safeWebUrl(field(raw,"URL")),reservation_url:safeWebUrl(field(raw,"SPATIAL_COVERAGE")),image_url:safeWebUrl(field(raw,"IMAGE_OBJECT")),organizer:field(raw,"CONTRIBUTOR"),
      source_name:this.source.name,source_url:this.source.url,source_license:this.source.license,source_reference_date:date,raw_data:raw};
  }
}
