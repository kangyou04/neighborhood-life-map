import "./env";
import { parseArgs } from "node:util";
import { getPool } from "../src/db/connection";
import { ExhibitionAdapter } from "../src/ingestion/exhibition-adapter";
import { ingestEvents } from "../src/ingestion/event-worker";
import { SeoulExhibitionAdapter } from "../src/ingestion/seoul-adapters";
const {values}=parseArgs({options:{source:{type:"string",default:"exhibition"},file:{type:"string"},"reference-date":{type:"string"}}});
if(!["exhibition","seoul-exhibition"].includes(values.source!))throw new Error("Unknown event source");
const pool=getPool();try{const result=await ingestEvents(pool,values.source==="seoul-exhibition"?new SeoulExhibitionAdapter():new ExhibitionAdapter(),{file:values.file,referenceDate:values["reference-date"]});console.log(JSON.stringify(result));if(result.status==="failed")process.exitCode=1;}finally{await pool.end();}
