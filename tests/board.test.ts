import "../scripts/env";
import test from "node:test";
import assert from "node:assert/strict";
import {scryptSync,randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import {Pool} from "pg";
import {boardSchema,boardPage,boardTimestamp} from "../src/lib/board";
import {NextRequest} from "next/server";
import {POST} from "../src/app/api/board/route";
import {createBoard,listBoard,changeBoard} from "../src/services/board";
test("board rejects blank, oversized and unexpected fields",()=>{
  const input={password:"board-test-password",kind:"suggestion",title:"테스트 제목",content:"게시판 저장 확인용 내용입니다.",nickname:""};
  assert.equal(boardSchema.parse(input).nickname,"익명");
  for(const invalid of [{...input,title:"  "},{...input,content:"짧음"},{...input,content:"a".repeat(3001)},{...input,kind:"other"},{...input,admin:true}])assert.equal(boardSchema.safeParse(invalid).success,false);
  assert.equal(boardPage("-1"),1);assert.equal(boardPage("1.5"),1);assert.equal(boardPage("2"),2);
  assert.equal(boardTimestamp("2026-10-05T05:36:00.510Z"),"2026-10-05 14:36 (KST)");
});
test("board accepts the actual local request host and rejects foreign origins and invalid bodies",async()=>{
  const request=(origin:string,contentType="application/json",body="{}")=>new NextRequest("http://localhost:3000/api/board",{method:"POST",headers:{host:"127.0.0.1:3000",origin,"content-type":contentType},body});
  assert.equal((await POST(request("http://127.0.0.1:3000"))).status,400);
  assert.equal((await POST(request("https://other.example"))).status,403);
  assert.equal((await POST(request("http://127.0.0.1:3000","text/plain"))).status,415);
  assert.equal((await POST(request("http://127.0.0.1:3000","application/json",JSON.stringify({content:"a".repeat(17000)})))).status,413);
});
test("isolated board persists literal text and atomically limits repeated posts",{skip:!process.env.DATABASE_URL},async()=>{
  const schema=`test_board_${randomUUID().replaceAll("-","")}`,admin=new Pool({connectionString:process.env.DATABASE_URL}),real=new Pool({connectionString:process.env.DATABASE_URL,max:4});
  await admin.query(`CREATE SCHEMA ${schema}`);
  const qualify=(sql:string)=>sql.replace(/\b(board_posts|board_rate_limits)\b/g,name=>`${schema}.${name}`);
  const pool={query:(sql:string,values?:unknown[])=>real.query(qualify(sql),values),connect:async()=>{const client=await real.connect();return {query:(sql:string,values?:unknown[])=>client.query(qualify(sql),values),release:()=>client.release()};}} as unknown as Pool;
  try{
    await pool.query(await readFile("db/005_board.sql","utf8"));
    await pool.query(await readFile("db/011_board_author.sql","utf8"));
    await pool.query((await readFile("db/006_board_management.sql","utf8")).split("CREATE TABLE")[0]);
    const input=boardSchema.parse({password:"board-test-password",kind:"error",title:"테스트 글 <script>",content:"<script>alert('literal only')</script>",nickname:""});
    const results=await Promise.all(Array.from({length:5},()=>createBoard(input,"same-visitor",pool)));
    assert.equal(results.filter(Boolean).length,3);assert.equal(results.filter(v=>v===null).length,2);
    const stored=await listBoard(1,pool);assert.equal(stored.posts.length,3);assert.equal(stored.posts[0].content,input.content);assert.equal(stored.posts[0].nickname,"익명");
    assert.equal((await listBoard(2,pool)).posts.length,0);
    await pool.query("UPDATE board_posts SET status='resolved',operator_reply='공식 연락처 확인 완료' WHERE id=$1",[stored.posts[0].id]);
    assert.equal((await listBoard(1,pool)).posts[0].status,"resolved");
    await pool.query("UPDATE board_posts SET deleted_at=now() WHERE id=$1",[stored.posts[0].id]);
    assert.equal((await listBoard(1,pool)).posts.length,2);
    await pool.query("UPDATE board_posts SET deleted_at=NULL WHERE id=$1",[stored.posts[0].id]);
    // Rejected visitor requests must roll back the global counter, preserving capacity for others.
    assert.equal((await pool.query("SELECT requests FROM board_rate_limits WHERE scope='global'")).rows[0].requests,3);
    await pool.query("UPDATE board_rate_limits SET window_start=now()-interval '2 minutes'");
    assert.ok(await createBoard(input,"same-visitor",pool));
    assert.equal((await listBoard(1,pool)).posts.length,4);
    const id=stored.posts[0].id;
    // Existing author credentials upgrade only after a successful authorized edit.
    const legacySalt='0'.repeat(32),legacyHash=`${legacySalt}:${scryptSync(input.password,legacySalt,64).toString('hex')}`;
    await pool.query('UPDATE board_posts SET password_hash=$2 WHERE id=$1',[id,legacyHash]);
    assert.equal((await changeBoard(id,'incorrect-password','author-test',{title:'수정된 제목',content:'비밀번호로 수정된 내용입니다.'},pool)).status,403);
    assert.equal((await listBoard(1,pool)).posts.find(p=>p.id===id)?.content,input.content);
    assert.equal((await changeBoard(id,input.password,'author-test',{title:'수정된 제목',content:'비밀번호로 수정된 내용입니다.'},pool)).status,200);
    assert.equal((await listBoard(1,pool)).posts.find(p=>p.id===id)?.title,'수정된 제목');
    assert.equal((await changeBoard(id,'incorrect-password','author-test',null,pool)).status,403);
    assert.equal((await changeBoard(id,input.password,'author-test',null,pool)).status,200);
    assert.equal((await listBoard(1,pool)).posts.some(p=>p.id===id),false);
    const secret=(await pool.query('SELECT password_hash FROM board_posts WHERE id=$1',[id])).rows[0].password_hash;
    assert.notEqual(secret,input.password);assert.match(secret,/^scrypt-v2:[a-f0-9]{32}:[a-f0-9]{128}$/);
    assert.equal('password_hash' in stored.posts[0],false);
    for(let i=0;i<10;i++)assert.equal((await changeBoard(id,'incorrect-password','brute-force-test',null,pool)).status,403);
    assert.equal((await changeBoard(id,input.password,'brute-force-test',null,pool)).status,429);
    await pool.query('DELETE FROM board_rate_limits');
    // New cookies cannot bypass the per-post password guessing cap.
    for(let i=0;i<20;i++)assert.equal((await changeBoard(id,'incorrect-password',`rotating-${i}`,null,pool)).status,403);
    assert.equal((await changeBoard(id,input.password,'another-cookie',null,pool)).status,429);
    await pool.query("INSERT INTO board_rate_limits(scope,window_start,requests) SELECT 'expired-'||n,now()-interval '2 days',1 FROM generate_series(1,130) n");
    const cleanupId=randomUUID();
    assert.equal((await changeBoard(cleanupId,'incorrect-password','cleanup-test',null,pool)).status,403);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM board_rate_limits WHERE scope LIKE 'expired-%'")).rows[0].n,30);
    await changeBoard(cleanupId,'incorrect-password','cleanup-test',null,pool);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM board_rate_limits WHERE scope LIKE 'expired-%'")).rows[0].n,0);


  }finally{await real.end();await admin.query(`DROP SCHEMA ${schema} CASCADE`);await admin.end();}
});
