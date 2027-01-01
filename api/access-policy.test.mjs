import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAccessPolicy} from './access-policy.mjs';
const identity={verified:true,revoked:false,subject:'user',memberships:[{tenant:'a',active:true,permissions:['corpus:read']}]};
const request={credential:'token',tenant:'a',permission:'corpus:read'};
for(const [id,provider,patch,expected] of [
 ['ALLOW',async()=>identity,{}, {allowed:true,subject:'user',tenant:'a'}],
 ['CROSS-TENANT',async()=>identity,{tenant:'b'},{allowed:false,reason:'FORBIDDEN'}],
 ['SCOPE',async()=>identity,{permission:'corpus:write'},{allowed:false,reason:'FORBIDDEN'}],
 ['REVOKED',async()=>({...identity,revoked:true}),{},{allowed:false,reason:'UNAUTHENTICATED'}],
 ['OFFLINE',async()=>{throw Error('offline')},{},{allowed:false,reason:'UNAUTHENTICATED'}],
 ['MISSING',async()=>identity,{credential:''},{allowed:false,reason:'UNAUTHENTICATED'}]
])test('REG-ACCESS-'+id+'-01',async()=>assert.deepEqual(await createAccessPolicy({verify:provider})({...request,...patch}),expected));
