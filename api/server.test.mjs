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

test('REG-API-CONTRACT-01 — public response matches documented constants and required fields',async()=>{
 const {readFile}=await import('node:fs/promises');
 const spec=JSON.parse(await readFile(new URL('./openapi.json',import.meta.url),'utf8'));
 assert.equal(spec.openapi,'3.1.0');
 assert.deepEqual(Object.keys(spec.paths).sort(),['/api/v1/capabilities','/health/live']);
 const server=createApi(); await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 for(const [path,operation] of Object.entries(spec.paths)){
 const response=await fetch('http://127.0.0.1:'+server.address().port+path);
 assert.equal(response.status,200);
 assert.match(response.headers.get('content-type'),/^application\/json/);
 const schema=operation.get.responses['200'].content['application/json'].schema;
 const body=await response.json();
 assert.deepEqual(Object.keys(body).sort(),schema.required.slice().sort());
 for(const key of schema.required)assert.deepEqual(body[key],schema.properties[key].const);
 }
 }finally{await new Promise(resolve=>server.close(resolve));}
});
