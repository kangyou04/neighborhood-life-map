import { readFile } from "node:fs/promises";
import {boundedText} from "../lib/http-security";
import type { RawRecord } from "./files";
export async function* standardPages(endpoint:string,mappingFile:string,fetchFn:typeof fetch=fetch):AsyncIterable<RawRecord[]> {
  const key=process.env.DATA_GO_KR_API_KEY;if(!key)throw new Error("DATA_GO_KR_API_KEY is required, or provide an official file");
  const provider=new URL(endpoint);if(provider.protocol!=="https:"||provider.hostname!=="api.data.go.kr"||provider.username||provider.password||provider.port)throw new Error("Standard API requires its verified HTTPS provider");
  const mapping=JSON.parse(await readFile(mappingFile,"utf8")) as Record<string,string>;
  for(let page=1;page<=10000;page++){
    const url=new URL(endpoint);url.search=new URLSearchParams({serviceKey:key,pageNo:String(page),numOfRows:"1000",type:"json"}).toString();
    let response:Response;try{response=await fetchFn(url,{redirect:"error",signal:AbortSignal.timeout(20000)});}catch{throw new Error("Standard API network request failed");}
    if(!response.ok)throw new Error("Standard API HTTP request failed");
    const payload=JSON.parse(await boundedText(response,10000000)) as {response?:{header?:{resultCode:string};body?:{items:RawRecord[]|{item:RawRecord[]|RawRecord};totalCount:number}}};
    const body=payload.response?.body;if(!body||!["00","0"].includes(payload.response?.header?.resultCode||""))throw new Error("Standard API result code or schema changed");
    const value=Array.isArray(body.items)?body.items:body.items?.item;const rows=Array.isArray(value)?value:value&&typeof value==="object"?[value]:[];
    if(!rows.length)return;
    yield rows.map(raw=>({...Object.fromEntries(Object.entries(mapping).map(([target,original])=>[target,raw[original]])),__original:raw}));
    if(rows.length<1000||(Number.isFinite(Number(body.totalCount))&&page*1000>=Number(body.totalCount)))return;
  }throw new Error("Standard API pagination limit exceeded");
}
