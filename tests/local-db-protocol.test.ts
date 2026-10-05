import test from 'node:test';
import assert from 'node:assert/strict';
import type {PGLiteSocketServer} from '@electric-sql/pglite-socket';
import {protectProtocolBatches} from '../scripts/local-db-protocol';
const frame=(type:string)=>{const bytes=Buffer.alloc(5);bytes[0]=type.charCodeAt(0);bytes.writeUInt32BE(4,1);return bytes;};
test('local extended protocol stays atomic and emits one completion after errors',async()=>{
 const calls:{id:number;message:Uint8Array}[]=[],responses:Buffer[]=[];
 const queryQueue={enqueue:async(id:number,message:Uint8Array,onData:(data:Uint8Array)=>void)=>{calls.push({id,message});onData(Buffer.concat([frame('E'),frame('Z'),frame('T'),frame('Z')]));return 20;},clearQueueForHandler:(_id:number)=>{void _id;}};
 protectProtocolBatches({queryQueue} as unknown as PGLiteSocketServer);
 const collect=(data:Uint8Array)=>responses.push(Buffer.from(data));
 await queryQueue.enqueue(1,frame('P'),collect);await queryQueue.enqueue(2,frame('P'),collect);await queryQueue.enqueue(1,frame('B'),collect);
 assert.equal(calls.length,0);await queryQueue.enqueue(1,frame('S'),collect);
 assert.equal(calls.length,1);assert.equal(calls[0].id,1);assert.deepEqual(calls[0].message,Buffer.concat([frame('P'),frame('B'),frame('S')]));
 assert.deepEqual(Buffer.concat(responses),Buffer.concat([frame('E'),frame('Z')]));
 queryQueue.clearQueueForHandler(2);await queryQueue.enqueue(2,frame('S'),collect);assert.deepEqual(calls[1].message,frame('S'));
});
