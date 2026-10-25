import {readFile,writeFile,rename} from "node:fs/promises";
import {restroomFacility,performanceFacility} from "../src/lib/discovery";
import {XMLParser} from "fast-xml-parser";
import {todayKorea} from "../src/lib/event-dates";
import {setTimeout as pause} from "node:timers/promises";
const file="data/official/seoul-restrooms.json";
// This is the JSON download form published by the official OA-22586 sheet page.
const response=await fetch("https://datafile.seoul.go.kr/bigfile/iot/sheet/json/download.do",{
  method:"POST",body:new URLSearchParams({srvType:"S",infId:"OA-22586",serviceKind:"0",pageNo:"1",ssUserId:"SAMPLE_VIEW",strWhere:"",strOrderby:"",filterCol:"",txtFilter:""}),
  redirect:"error",signal:AbortSignal.timeout(30000),
});
if(!response.ok)throw new Error("공식 화장실 다운로드 실패 · 기존 자료 유지");
const text=await response.text();if(text.length>6000000)throw new Error("응답 크기 초과 · 기존 자료 유지");
const data=JSON.parse(text),previous=JSON.parse(await readFile(file,"utf8"));
const checkedAt=new Date().toISOString();
if(!Array.isArray(data.DATA)||data.DATA.length<Math.max(1000,previous.rows.length*.8)||data.DATA.some((row:Record<string,unknown>)=>!restroomFacility(row,checkedAt)))throw new Error("원본 구조·좌표·건수 검증 실패 · 기존 자료 유지");
await writeFile(`${file}.tmp`,JSON.stringify({checkedAt,rows:data.DATA}));
await rename(`${file}.tmp`,file);
console.log(JSON.stringify({source:"seoul-restroom",status:"updated",records:data.DATA.length}));

const parser=new XMLParser({parseTagValue:false}),proxy="https://k-skill-proxy.nomadamas.org/v1/kopis";
async function xml(path:string){
  // Public proxy: avoid burst requests while validating the snapshot.
  await pause(2000);
  const response=await fetch(`${proxy}/${path}`,{signal:AbortSignal.timeout(20000),redirect:"error"});
  if(!response.ok)throw new Error(`공연 원본 조회 실패 (${response.status}) · 기존 공연 자료 유지`);
  const text=await response.text();if(text.length>3000000)throw new Error("공연 응답 크기 초과");
  const parsed=parser.parse(text);if(!parsed.dbs)throw new Error("공연 원본 형식 변경");return parsed.dbs.db;
}
const start=todayKorea(),end=new Date(`${start}T00:00:00Z`);end.setUTCDate(end.getUTCDate()+30);
const list=await xml(`performances?${new URLSearchParams({start:start.replaceAll("-",""),end:end.toISOString().slice(0,10).replaceAll("-",""),areaCode:"11",limit:"50"})}`);
if(!list)throw new Error("공연 원본 0건 · 기존 자료 유지");
const rows=[],venues=new Map();
for(const item of Array.isArray(list)?list:[list]){
  if(!/^PF\d+$/.test(item.mt20id))throw new Error("공연 ID 형식 변경");
  const show=await xml(`performances/${item.mt20id}`);
  if(!/^FC\d+$/.test(show?.mt10id||""))throw new Error("공연장 ID 형식 변경");
  if(!venues.has(show.mt10id))venues.set(show.mt10id,await xml(`facilities/${show.mt10id}`));
  const row=performanceFacility(show,venues.get(show.mt10id),checkedAt);
  if(!row)throw new Error("공연 좌표·이름 검증 실패 · 기존 자료 유지");rows.push(row);
  if(rows.length%10===0)console.log(JSON.stringify({source:"kopis",validated:rows.length}));
}
if(rows.length===0)throw new Error("검증된 공연 0건 · 기존 자료 유지");
const performanceFile="data/official/seoul-performances.json";
await writeFile(`${performanceFile}.tmp`,JSON.stringify({checkedAt,rows}));await rename(`${performanceFile}.tmp`,performanceFile);
console.log(JSON.stringify({source:"kopis",status:"updated",records:rows.length}));
