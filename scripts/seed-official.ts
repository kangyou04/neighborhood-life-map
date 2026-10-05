import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
const manifest=JSON.parse(await readFile("data/official/manifest.json","utf8")) as {sources:{source:string;file:string;reference_date?:string;sha256:string}[]};
for(const source of manifest.sources){const file=`data/official/${source.file}`,bytes=await readFile(file);if(createHash("sha256").update(bytes).digest("hex")!==source.sha256)throw new Error("Official snapshot checksum mismatch");const args=["--import","tsx","scripts/ingest.ts","--source",source.source,"--file",file];if(source.reference_date)args.push("--reference-date",source.reference_date);const result=spawnSync(process.execPath,args,{stdio:"inherit"});if(result.status!==0)throw new Error("Official seed interrupted; existing data was preserved");}
