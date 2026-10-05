import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
let running=0;
async function derive(password:string,salt:string,strong:boolean){
  if(running>=2)throw new Error('Password verification capacity reached');
  running++;
  try{return await new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,{N:strong?131072:16384,r:8,p:1,maxmem:160*1024*1024},(error,key)=>error?reject(error):resolve(key)));}
  finally{running--;}
}
export async function hashBoardPassword(password:string){const salt=randomBytes(16).toString('hex');const key=await derive(password,salt,true);return `scrypt-v2:${salt}:${key.toString('hex')}`;}
export async function checkBoardPassword(password:string,encoded:string|null){
  if(!encoded||!/^(scrypt-v2:)?[a-f0-9]{32}:[a-f0-9]{128}$/.test(encoded))return false;
  const strong=encoded.startsWith('scrypt-v2:'),[salt,hash]=(strong?encoded.slice(10):encoded).split(':');
  return timingSafeEqual(await derive(password,salt,strong),Buffer.from(hash,'hex'));
}
