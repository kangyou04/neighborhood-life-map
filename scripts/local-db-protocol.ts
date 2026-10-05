import type {PGLiteSocketServer} from "@electric-sql/pglite-socket";
// pglite-socket 0.2.11 queues individual protocol messages, which lets another
// connection overwrite unnamed prepared statements before Execute/Sync.
// Keep an extended-protocol cycle atomic without changing transaction ownership.
export function protectProtocolBatches(server:PGLiteSocketServer){
 const queue=Reflect.get(server,"queryQueue") as {enqueue:(id:number,message:Uint8Array,onData:(data:Uint8Array)=>void)=>Promise<number>;clearQueueForHandler:(id:number)=>void};
 if(typeof queue?.enqueue!=="function"||typeof queue.clearQueueForHandler!=="function")throw new Error("Unsupported local database socket queue");
 const pending=new Map<number,Uint8Array[]>(),enqueue=queue.enqueue.bind(queue),clear=queue.clearQueueForHandler.bind(queue);
 queue.enqueue=async(id,message,onData)=>{
  const type=String.fromCharCode(message[0]);
  if('PBDEC'.includes(type)){const batch=pending.get(id)||[];batch.push(message);pending.set(id,batch);return 0;}
  if(type==='S'||type==='H'){
   const batch=pending.get(id);if(batch){pending.delete(id);const responses:Buffer[]=[];
    const result=await enqueue(id,Buffer.concat([...batch,message]),data=>responses.push(Buffer.from(data)));
    const response=Buffer.concat(responses),messages:Buffer[]=[];let ready:Buffer|undefined,error=false;
    for(let offset=0;offset+5<=response.length;){const length=1+response.readUInt32BE(offset+1),part=response.subarray(offset,offset+length);offset+=length;
     if(part[0]===90)ready=part;
     else if(!error){messages.push(part);if(part[0]===69)error=true;}
    }
    if(ready)messages.push(ready);onData(Buffer.concat(messages));return result;}
  }
  return enqueue(id,message,onData);
 };
 queue.clearQueueForHandler=id=>{pending.delete(id);clear(id);};
}
