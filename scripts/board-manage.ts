import "./env";
import {parseArgs} from "node:util";
import {readFile} from "node:fs/promises";
import {z} from "zod";
import {getPool} from "../src/db/connection";
const {values}=parseArgs({options:{id:{type:"string"},status:{type:"string"},"reply-file":{type:"string"},delete:{type:"boolean"},restore:{type:"boolean"}}});
const id=z.string().uuid().parse(values.id);
const status=values.status?z.enum(["received","reviewing","resolved"]).parse(values.status):null;
const reply=values["reply-file"]?z.string().trim().max(3000).parse(await readFile(values["reply-file"],"utf8")):null;
if(values.delete&&values.restore)throw new Error("Choose delete or restore");
if(!status&&reply===null&&!values.delete&&!values.restore)throw new Error("Specify --status, --reply-file, --delete or --restore");
// Operator actions require access to the server's local terminal and DB credential.
// No unauthenticated management endpoint is exposed to public visitors.
const pool=getPool();
try{const result=await pool.query("UPDATE board_posts SET status=COALESCE($2,status),operator_reply=COALESCE($3,operator_reply),processed_at=now(),deleted_at=CASE WHEN $4 THEN now() WHEN $5 THEN NULL ELSE deleted_at END WHERE id=$1 RETURNING id,status,deleted_at",[id,status,reply,Boolean(values.delete),Boolean(values.restore)]);if(!result.rowCount)throw new Error("Post not found");console.log(JSON.stringify(result.rows[0]));}finally{await pool.end();}
