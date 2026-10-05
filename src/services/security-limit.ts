import {getPool} from '../db/connection';
// Shared across processes/restarts. Only fixed route scopes, never IPs or raw searches.
export async function securityLimit(scope:string,limit:number){
  const result=await getPool().query(`INSERT INTO board_rate_limits(scope,window_start,requests) VALUES($1,date_trunc('minute',now()),1)
    ON CONFLICT(scope) DO UPDATE SET window_start=EXCLUDED.window_start,requests=CASE WHEN board_rate_limits.window_start<EXCLUDED.window_start THEN 1 ELSE board_rate_limits.requests+1 END
    WHERE board_rate_limits.window_start<EXCLUDED.window_start OR board_rate_limits.requests<$2 RETURNING requests`,[`security:${scope}`,limit]);
  return !!result.rowCount;
}
