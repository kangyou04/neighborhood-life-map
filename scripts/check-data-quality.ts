import './env';
import {getPool} from '../src/db/connection';
import {checkSourceQuality} from '../src/ingestion/quality';
const p=getPool();try{const sources=(await p.query('SELECT id FROM facility_sources ORDER BY id')).rows;for(const s of sources){const r=await checkSourceQuality(p,s.id);console.log(JSON.stringify({source:s.id,total:r.total,coordinates:r.coordinates,missing_districts:r.missing_districts.length}));}}finally{await p.end();}
