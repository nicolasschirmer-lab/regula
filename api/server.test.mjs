import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApi} from './server.mjs';
async function withApi(fn){
 const server=createApi(); await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{await fn('http://127.0.0.1:'+server.address().port);}
 finally{await new Promise(resolve=>server.close(resolve));}
}
for(const [id,path,status,body] of [
 ['REG-API-LIVE-01','/health/live',200,{status:'alive'}],
 ['REG-API-CAP-01','/api/v1/capabilities',200,{apiVersion:'1',businessEnabled:false,authenticationReady:false}],
 ['REG-API-DENY-01','/api/v1/rules',403,{error:'BUSINESS_DISABLED'}],
 ['REG-API-UNKNOWN-01','/unknown',404,{error:'NOT_FOUND'}]
]){
 test(id,()=>withApi(async base=>{const r=await fetch(base+path);assert.equal(r.status,status);assert.deepEqual(await r.json(),body);}));
}
test('REG-API-METHOD-01',()=>withApi(async base=>{const r=await fetch(base+'/health/live',{method:'POST'});assert.equal(r.status,405);assert.deepEqual(await r.json(),{error:'METHOD_NOT_ALLOWED'});}));
test('REG-API-CACHE-01',()=>withApi(async base=>{for(const path of ['/health/live','/api/v1/capabilities','/api/v1/rules','/unknown']){const r=await fetch(base+path);assert.equal(r.headers.get('cache-control'),'no-store');await r.text();}}));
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
