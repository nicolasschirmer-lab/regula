import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApi} from './server.mjs';
test('public endpoints and fail closed boundary',async()=>{
 const server=createApi(); await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 const base='http://127.0.0.1:'+server.address().port;
 for(const [path,status,body] of [['/health/live',200,{status:'alive'}],['/api/v1/capabilities',200,{apiVersion:'1',businessEnabled:false,authenticationReady:false}],['/api/v1/rules',403,{error:'BUSINESS_DISABLED'}],['/unknown',404,{error:'NOT_FOUND'}]]){
 const r=await fetch(base+path);assert.equal(r.status,status);assert.deepEqual(await r.json(),body);assert.equal(r.headers.get('cache-control'),'no-store');
 }
 assert.equal((await fetch(base+'/health/live',{method:'POST'})).status,405);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
