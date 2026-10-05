import { XMLParser,XMLValidator } from "fast-xml-parser";
import type { RawRecord } from "./files";
export function parseXmlItems(text:string,itemTag="item"):{rows:RawRecord[];total:number|null;code:string|null} {
  if(/<!DOCTYPE|<!ENTITY/i.test(text))throw new Error("XML external entities and DTDs are not accepted");
  if(XMLValidator.validate(text)!==true)throw new Error("Provider XML is malformed");
  const parsed=new XMLParser({ignoreAttributes:true,parseTagValue:false,trimValues:true,processEntities:true}).parse(text) as Record<string,unknown>;
  let rows:RawRecord[]=[];let total:number|null=null;let code:string|null=null;
  function walk(value:unknown){if(!value||typeof value!=="object")return;for(const [key,v] of Object.entries(value)){if(key===itemTag){rows=Array.isArray(v)?v:v&&typeof v==="object"?[v]:[];}else if(["totalCount","list_total_count"].includes(key)&&/^\d+$/.test(String(v)))total=Number(v);else if(["resultCode","RESULT_CODE","code","CODE"].includes(key))code=String(v);else walk(v);}}
  walk(parsed);return {rows,total,code};
}
