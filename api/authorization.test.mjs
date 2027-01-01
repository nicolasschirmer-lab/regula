import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authorize} from './authorization.mjs';
const membership={tenant:'a',active:true,permissions:['corpus:read']};
const identity={verified:true,revoked:false,subject:'user',memberships:[membership]};
const request={identity,tenant:'a',permission:'corpus:read'};
test('REG-AUTH-ALLOW-01',()=>assert.equal(authorize(request),true));
for(const [id,patch] of [
 ['MISSING',{identity:null}],
 ['UNVERIFIED',{identity:{...identity,verified:false}}],
 ['REVOKED',{identity:{...identity,revoked:true}}],
 ['UNKNOWN-REVOCATION',{identity:{...identity,revoked:undefined}}],
 ['CROSS-TENANT',{tenant:'b'}],
 ['SCOPE',{permission:'corpus:write'}],
 ['INACTIVE',{identity:{...identity,memberships:[{...membership,active:false}]}}],
 ['DUPLICATE',{identity:{...identity,memberships:[membership,membership]}}],
 ['EMPTY-TENANT',{tenant:''}],
 ['EMPTY-SUBJECT',{identity:{...identity,subject:''}}]
])test('REG-AUTH-'+id+'-01',()=>assert.equal(authorize({...request,...patch}),false));
