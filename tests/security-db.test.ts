import '../scripts/env';
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';

test('security migration is idempotent and denies direct table access while preserving restricted server queries',{skip:!process.env.DATABASE_URL},async()=>{
 const suffix=randomUUID().replaceAll('-',''),schema=`test_security_${suffix}`,outsider=`test_visitor_${suffix}`;
 const pool=new Pool({connectionString:process.env.DATABASE_URL,max:1});
 const sql=(await readFile('db/012_security.sql','utf8')).replace(/\bpublic\b/g,schema);
 const tables=[...sql.matchAll(/'([a-z_]+)'/g)].map(m=>m[1]).filter(s=>!['anon','authenticated','neighborhood_runtime','neighborhood_server_only',schema].includes(s));
 try{
  await pool.query(`CREATE SCHEMA ${schema}`);
  for(const name of [...new Set(tables)])await pool.query(`CREATE TABLE ${schema}.${name}(id text PRIMARY KEY${name==='board_rate_limits'?',window_start timestamptz':''})`);
  await pool.query(`INSERT INTO ${schema}.board_posts VALUES('private-post')`);
  await pool.query(`INSERT INTO ${schema}.facilities VALUES('official-facility')`);
  await pool.query(sql);await pool.query(sql);
  const secured=await pool.query('SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname=$1 AND c.relrowsecurity',[schema]);
  assert.equal(secured.rows[0].n,23);
  await pool.query(`CREATE ROLE ${outsider} NOLOGIN`);
  await pool.query(`GRANT USAGE ON SCHEMA ${schema} TO ${outsider}`);
  // Simulate even an accidental direct API table grant: RLS must still hide rows.
  await pool.query(`GRANT SELECT,INSERT ON ${schema}.board_posts TO ${outsider}`);
  await pool.query('BEGIN');await pool.query(`SET LOCAL ROLE ${outsider}`);
  assert.equal((await pool.query(`SELECT * FROM ${schema}.board_posts`)).rowCount,0);
  await assert.rejects(pool.query(`INSERT INTO ${schema}.board_posts VALUES('forged-post')`),{code:'42501'});
  await pool.query('ROLLBACK');
  await pool.query('BEGIN');await pool.query('SET LOCAL ROLE neighborhood_runtime');
  assert.equal((await pool.query(`SELECT * FROM ${schema}.facilities`)).rowCount,1);
  await pool.query(`INSERT INTO ${schema}.board_posts VALUES('authorized-post')`);
  assert.equal((await pool.query(`SELECT * FROM ${schema}.board_posts`)).rowCount,2);
  await assert.rejects(pool.query(`INSERT INTO ${schema}.facilities VALUES('unapproved-facility')`),{code:'42501'});
  await pool.query('ROLLBACK');
  await pool.query('BEGIN');await pool.query('SET LOCAL ROLE neighborhood_runtime');
  await assert.rejects(pool.query(`SELECT * FROM ${schema}.source_records`),{code:'42501'});
  await pool.query('ROLLBACK');
 }finally{
  await pool.query('ROLLBACK');await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  await pool.query(`DROP ROLE IF EXISTS ${outsider}`);await pool.end();
 }
});
