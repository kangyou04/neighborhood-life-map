import "server-only";
import {createHmac,timingSafeEqual,randomBytes} from "node:crypto";
const secret=()=>process.env.ADMIN_DATA_HEALTH_SECRET||"";
export function validAdminPassword(value:string){const key=secret(),candidate=Buffer.from(value),expected=Buffer.from(key);return key.length>=32&&candidate.length===expected.length&&timingSafeEqual(candidate,expected);}
export function adminSession(){const payload=`${Date.now()+3600000}.${randomBytes(16).toString('hex')}`;return `${payload}.${createHmac('sha256',secret()).update(payload).digest('hex')}`;}
export function validAdminSession(value?:string){if(!value||secret().length<32)return false;const parts=value.split('.');if(parts.length!==3)return false;const [expires,nonce,signature]=parts;if(!/^\d{13}$/.test(expires)||!/^[a-f0-9]{32}$/.test(nonce)||!/^[a-f0-9]{64}$/.test(signature)||Number(expires)<=Date.now()||Number(expires)>Date.now()+3600000)return false;return timingSafeEqual(Buffer.from(signature),Buffer.from(createHmac('sha256',secret()).update(`${expires}.${nonce}`).digest('hex')));}
