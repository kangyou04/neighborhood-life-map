import {hashBoardPassword,checkBoardPassword} from "./board-password";
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { getPool } from "../db/connection";
import type { BoardInput,BoardPost } from "../lib/board";
const expiredLimitsSql="DELETE FROM board_rate_limits WHERE scope IN (SELECT scope FROM board_rate_limits WHERE window_start<now()-interval '1 day' ORDER BY window_start LIMIT 100) AND window_start<now()-interval '1 day'";
export async function listBoard(page=1,pool:Pool=getPool()){
  const result=await pool.query<BoardPost>("SELECT id,kind,title,content,nickname,created_at,status,operator_reply,processed_at,(password_hash IS NOT NULL) AS author_editable FROM board_posts WHERE deleted_at IS NULL ORDER BY created_at DESC,id DESC LIMIT 21 OFFSET $1",[(page-1)*20]);
  return {posts:result.rows.slice(0,20),hasNext:result.rows.length>20};
}
export async function createBoard(input:BoardInput,visitor:string,pool:Pool=getPool()){
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    // Atomic DB counters survive server restarts and concurrent requests. No IP is retained.
    for(const [scope,limit] of [["global",20],[`visitor:${visitor}`,3]] as const){
      const result=await client.query(`INSERT INTO board_rate_limits(scope,window_start,requests) VALUES($1,date_trunc('minute',now()),1)
        ON CONFLICT(scope) DO UPDATE SET window_start=EXCLUDED.window_start,requests=CASE WHEN board_rate_limits.window_start<EXCLUDED.window_start THEN 1 ELSE board_rate_limits.requests+1 END
        WHERE board_rate_limits.window_start<EXCLUDED.window_start OR board_rate_limits.requests<$2 RETURNING requests`,[scope,limit]);
      if(!result.rowCount){await client.query("ROLLBACK");return null;}
    }
    const passwordHash=await hashBoardPassword(input.password);
    const result=input.facility_id?await client.query<BoardPost>("INSERT INTO board_posts(id,kind,title,content,nickname,facility_id,error_type,password_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,kind,title,content,nickname,created_at",[randomUUID(),input.kind,input.title,input.content,input.nickname,input.facility_id,input.error_type,passwordHash]):await client.query<BoardPost>("INSERT INTO board_posts(id,kind,title,content,nickname,password_hash) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,kind,title,content,nickname,created_at",[randomUUID(),input.kind,input.title,input.content,input.nickname,passwordHash]);
    await client.query(expiredLimitsSql);
    await client.query("COMMIT");return {...result.rows[0],author_editable:true};
  }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
}

export async function changeBoard(id:string,password:string,visitor:string,edit:{title:string;content:string}|null,pool:Pool=getPool()){
 for(const [scope,limit] of [['author:global',100],[`author:${visitor}`,10],[`author:post:${id}`,20]] as const){
 const limited=await pool.query(`INSERT INTO board_rate_limits(scope,window_start,requests) VALUES($1,date_trunc('minute',now()),1)
 ON CONFLICT(scope) DO UPDATE SET window_start=EXCLUDED.window_start,requests=CASE WHEN board_rate_limits.window_start<EXCLUDED.window_start THEN 1 ELSE board_rate_limits.requests+1 END
 WHERE board_rate_limits.window_start<EXCLUDED.window_start OR board_rate_limits.requests<$2 RETURNING requests`,[scope,limit]);
 if(!limited.rowCount)return {status:429,error:'잠시 후 다시 시도해 주세요.'};
 if(scope==='author:global')await pool.query(expiredLimitsSql);
 }
 const found=await pool.query('SELECT password_hash FROM board_posts WHERE id=$1 AND deleted_at IS NULL',[id]);
 if(!await checkBoardPassword(password,found.rows[0]?.password_hash||null))return {status:403,error:'비밀번호가 일치하지 않거나 작성자 인증을 할 수 없는 글입니다.'};
 const upgraded=edit&&!found.rows[0].password_hash.startsWith('scrypt-v2:')?await hashBoardPassword(password):found.rows[0].password_hash;
 const result=edit?await pool.query<BoardPost>(`UPDATE board_posts SET title=$2,content=$3,password_hash=$5,updated_at=now() WHERE id=$1 AND deleted_at IS NULL AND password_hash=$4 RETURNING id,kind,title,content,nickname,created_at,status,operator_reply,processed_at,(password_hash IS NOT NULL) AS author_editable`,[id,edit.title,edit.content,found.rows[0].password_hash,upgraded]):await pool.query('UPDATE board_posts SET deleted_at=now() WHERE id=$1 AND deleted_at IS NULL AND password_hash=$2 RETURNING id',[id,found.rows[0].password_hash]);
 return result.rowCount?{status:200,post:edit?result.rows[0]:undefined}:{status:409,error:'글이 변경되었습니다. 다시 확인해 주세요.'};
}
