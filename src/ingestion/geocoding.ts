import {boundedText} from "../lib/http-security";
import { coordinates } from "./normalize";
export interface GeocodingProvider{geocode(address:string):Promise<{latitude:number;longitude:number}|null>}
export class KakaoGeocodingProvider implements GeocodingProvider{
  constructor(private key:string,private fetchFn:typeof fetch=fetch){}
  async geocode(address:string){
    const url=new URL("https://dapi.kakao.com/v2/local/search/address.json");url.search=new URLSearchParams({query:address,analyze_type:"exact",size:"2"}).toString();
    let response:Response;try{response=await this.fetchFn(url,{headers:{Authorization:`KakaoAK ${this.key}`},redirect:"error",signal:AbortSignal.timeout(15000)});}catch{throw new Error("Geocoding network failure");}
    if(!response.ok)throw new Error("Geocoding provider rejected request");
    const data=JSON.parse(await boundedText(response,10000000)) as {meta?:{total_count:number};documents?:{x:string;y:string;address_type:string}[]};
    // Multiple matches and area centroids are not reliable facility locations.
    if(data.meta?.total_count!==1||data.documents?.length!==1)return null;
    const doc=data.documents[0];if(!["ROAD_ADDR","REGION_ADDR"].includes(doc.address_type))return null;
    const point=coordinates({위도:doc.y,경도:doc.x});return point.latitude===null||point.longitude===null?null:{latitude:point.latitude,longitude:point.longitude};
  }
}
