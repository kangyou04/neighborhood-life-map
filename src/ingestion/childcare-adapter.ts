import {boundedText} from "../lib/http-security";
import { sources,type Source } from "./sources";
import { readRecords,type RawRecord } from "./files";
import { baseFacility,field,referenceDate } from "./normalize";
import type { SourceAdapter,IngestionOptions } from "./adapters";
import { parseXmlItems } from "./xml";
import { normalizePhone } from "../lib/actions";
import { safeWebUrl } from "../lib/validation";
export class ChildcareAdapter implements SourceAdapter {
  source:Source=sources.childcare;
  async *fetch(options:IngestionOptions){
    if(options.file){yield await readRecords(options.file);return;}
    const key=process.env.CHILDCARE_API_KEY,endpoint=process.env.CHILDCARE_API_URL;
    const areas=(process.env.CHILDCARE_AREA_CODES||"").split(",").filter(Boolean);
    if(!key||!endpoint||!areas.length)throw new Error("Set CHILDCARE_API_KEY, a verified HTTPS CHILDCARE_API_URL, and official CHILDCARE_AREA_CODES, or provide an official file");
    if(new URL(endpoint).protocol!=="https:" || new URL(endpoint).hostname!=="api.childcare.go.kr" || new URL(endpoint).username || new URL(endpoint).password || new URL(endpoint).port)throw new Error("Childcare credentials require a verified HTTPS endpoint");
    for(const area of areas){
      if(!/^\d{5}$/.test(area))throw new Error("Childcare area code must be an official 5-digit code");
      const url=new URL(endpoint);url.search=new URLSearchParams({key,arcode:area}).toString();
      let response:Response;try{response=await (options.fetchFn||fetch)(url,{redirect:"error",signal:AbortSignal.timeout(20000)});}catch{throw new Error("Childcare network request failed");}
      if(!response.ok)throw new Error("Childcare provider HTTP request failed");
      const parsed=parseXmlItems(await boundedText(response,10000000));
      if(parsed.code&&parsed.code!=="00")throw new Error("Childcare provider returned an error code");
      if(parsed.rows.length)yield parsed.rows;
      // Official cpmsapi021 partitions by arcode, not a made-up page parameter.
    }
  }
  normalize(raw:RawRecord,options:IngestionOptions){
    const mapped={...raw,시도:field(raw,"sidoname"),시군구:field(raw,"sigunguname"),주소:field(raw,"craddr","주소"),위도:field(raw,"la","La","위도"),경도:field(raw,"lo","Lo","경도")};
    const f=baseFacility(mapped,this.source,"CHILDCARE",field(raw,"crname","어린이집명"),field(raw,"stcode","어린이집코드"),options.referenceDate||null);
    f.raw_data=raw;f.source_reference_date=referenceDate(field(raw,"datastdrdt")||options.referenceDate||null);
    const types:Record<string,string>={"국공립":"PUBLIC","민간":"PRIVATE","가정":"HOME","직장":"WORKPLACE","부모협동":"COOPERATIVE","사회복지법인":"SOCIAL_WELFARE","법인·단체등":"OTHER"};
    f.subcategory=types[field(raw,"crtypename")||""]||"OTHER";
    const labels:Record<string,string>={crfaxno:"팩스번호",crtypename:"설립유형",crstatusname:"운영상태",crcapat:"정원",crchcnt:"현원",chcrtescnt:"보육교직원수",nrtrroomcnt:"보육실수",nrtrroomsize:"보육실면적",plgrdco:"놀이터수",cctvinstlcnt:"CCTV수",crcargbname:"통학차량",crcnfmdt:"인가일"};
    for(const [key,label] of Object.entries(labels)){const value=field(raw,key,key[0].toUpperCase()+key.slice(1));if(value!==null)f.attributes[label]=value;}
    f.phone=normalizePhone(field(raw,"crtelno","Crtelno","crtel","어린이집전화번호"))?.display??null;f.homepage_url=safeWebUrl(field(raw,"crhome","Chrome","홈페이지주소"));

    return f;
  }
}
