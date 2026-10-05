import "./env";
import {readFile,writeFile,mkdir,readdir} from "node:fs/promises";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {adapterFor} from "../src/ingestion/adapters";
import {sources,type SourceKey} from "../src/ingestion/sources";
import {readRecords,parseCsv} from "../src/ingestion/files";
import {ingest} from "../src/ingestion/worker";
import {getPool} from "../src/db/connection";
const manifest=JSON.parse(await readFile("data/official/manifest.json","utf8")) as {sources:{source:SourceKey;file:string;records_received:number;reference_date:string|null;sha256:string}[]};
const pool=getPool();await mkdir("work/refresh",{recursive:true});
async function record(id:string,status:string,message:string){await pool.query("INSERT INTO data_refresh_checks(source_id,status,message) VALUES($1,$2,$3) ON CONFLICT(source_id) DO UPDATE SET checked_at=now(),status=EXCLUDED.status,message=EXCLUDED.message",[id,status,message]);console.log(JSON.stringify({source:id,status,message}));}
async function download(url:string){const parsed=new URL(url);if(parsed.protocol!=="https:"||!(["data.go.kr","seoul.go.kr","mapo.go.kr"].some(domain=>parsed.hostname===domain||parsed.hostname.endsWith(`.${domain}`))))throw new Error("Unapproved export host");const response=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:"error"});if(!response.ok)throw new Error("Official download unavailable");const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length>30000000)throw new Error("Export exceeds size limit");return bytes;}
try{
 for(const entry of manifest.sources){
  const previous=(await pool.query("SELECT status FROM data_refresh_checks WHERE source_id=$1",[entry.source])).rows[0];
  if(previous?.status==="failed"&&!process.argv.includes("--retry-failed")){console.log(JSON.stringify({source:entry.source,status:"review_required",message:"이전 갱신 실패 · 원인 확인 전 재시도 중지"}));continue;}
  try{
   // Portal CSV downloads are discovered from the current official metadata.
   // Seoul exports without a stable HTTPS download are explicitly marked for review.
   const source=sources[entry.source];
   if(!source.url.includes("data.go.kr/data/")||!source.url.endsWith("fileData.do")){await record(entry.source,"manual","공식 자동 다운로드 경로 확인 필요 · 기존 데이터 유지");continue;}
   const html=(await download(entry.source==="mapo-community-center"?"https://www.mapo.go.kr/site/main/openData/view?dataId=199":source.url)).toString("utf8");
   const match=html.match(/"contentUrl"\s*:\s*"([^"]+)"/i);
   let url;
   if(entry.source==="mapo-community-center"){
    const link=html.match(/href="([^"]*\/file\/download\/uu\/[^\"]+)"[^>]*>[\s\S]{0,600}?\.csv/i);
    if(!link)throw new Error("No official CSV link");url=new URL(link[1],"https://www.mapo.go.kr").href;
   }else{if(!match)throw new Error("No official content URL");url=JSON.parse(`"${match[1]}"`).replaceAll("&amp;","&");}
   let bytes=await download(url);const file=`work/refresh/${entry.source}.csv`;
   if(bytes[0]===0x50&&bytes[1]===0x4b){
    const zip=resolve(`work/refresh/${entry.source}.zip`),directory=resolve(`work/refresh/${entry.source}-archive`);
    await writeFile(zip,bytes);
    // Built-in Windows extraction; paths are fixed source IDs, never supplied by downloads.
    await promisify(execFile)("powershell.exe",["-NoProfile","-Command",`Expand-Archive -LiteralPath '${zip.replaceAll("'","''")}' -DestinationPath '${directory.replaceAll("'","''")}' -Force`]);
    const csv=(await readdir(directory)).filter(name=>name.toLowerCase().endsWith(".csv"));
    const dated=csv.map(name=>({name,date:name.match(/\((\d{8})\)/)?.[1]})).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
    if(!dated.length||(dated.length>1&&(!dated[0].date||dated[0].date===dated[1].date)))throw new Error("Ambiguous CSV archive");
    bytes=await readFile(`${directory}/${dated[0].name}`);
   }
   await writeFile(file,bytes);
   let rows;
   if(entry.source==="mapo-community-center"){
    let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{text=new TextDecoder("euc-kr",{fatal:true}).decode(bytes);}
    rows=parseCsv(text.split(/\r?\n/).map(line=>line.replace(/,$/,"")).join("\n"));
   }else rows=await readRecords(file);
   const adapter=adapterFor(entry.source);
   if(rows.length<Math.max(1,Math.floor(entry.records_received*.8)))throw new Error("Unexpected record count drop");
   for(const row of rows)adapter.normalize(row,{});
   const output=entry.file.endsWith(".json")?Buffer.from(JSON.stringify(rows,null,2)):bytes;
   const hash=createHash("sha256").update(output).digest("hex");
   const old=await readFile(`data/official/${entry.file}`);
   if(createHash("sha256").update(old).digest("hex")===hash){await record(entry.source,"unchanged",`공식 원본 확인 · ${rows.length}건 · 변경 없음`);continue;}
   const normalizedFile=`work/refresh/${entry.source}.json`;await writeFile(normalizedFile,JSON.stringify(rows));
   const result=await ingest(pool,adapter,{file:normalizedFile});
   if(result.status!=="success")throw new Error("Import incomplete");
   await writeFile(`work/refresh/${entry.source}-previous.bin`,old);
   // Keep canonical JSON exports for administrative adapters.
   await writeFile(`data/official/${entry.file}`,output);
   entry.sha256=createHash("sha256").update(output).digest("hex");entry.records_received=rows.length;
   await writeFile("data/official/manifest.json",JSON.stringify(manifest,null,2)+"\n");
   await record(entry.source,"updated",`공식 원본 갱신 · ${rows.length}건`);
  }catch{await record(entry.source,"failed","갱신 실패 · 다운로드 형식/필드/건수 확인 필요 · 기존 시설 삭제 안 함");process.exitCode=1;}
 }
}finally{await pool.end();}
