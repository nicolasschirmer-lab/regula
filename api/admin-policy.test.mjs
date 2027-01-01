import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authorizeAdmin} from './admin-policy.mjs';
const identity={verified:true,revoked:false,subject:'admin',memberships:[{tenant:'a',active:true,permissions:['membership:admin','corpus:read']}]};
const request={identity,subject:'alice',tenant:'a',action:'GRANT',permission:'corpus:read'};
test('REG-ADP-ALLOW-01',()=>{assert.equal(authorizeAdmin(request),true);assert.equal(authorizeAdmin({...request,action:'REVOKE'}),true)});
for(const [id,patch] of [
 ['UNVERIFIED',{identity:{...identity,verified:false}}],
 ['REVOKED',{identity:{...identity,revoked:true}}],
 ['TENANT',{tenant:'b'}],
 ['SELF',{subject:'admin'}],
 ['NOADMIN',{identity:{...identity,memberships:[{tenant:'a',active:true,permissions:['corpus:read']}]}}],
 ['UNHELD',{permission:'corpus:write'}],
 ['PRIVILEGED',{permission:'membership:admin'}],
 ['LIFECYCLE',{action:'ACTIVATE',permission:null}],
 ['DUPLICATE',{identity:{...identity,memberships:[...identity.memberships,...identity.memberships]}}],
 ['INACTIVE',{identity:{...identity,memberships:[{...identity.memberships[0],active:false}]}}]
])test('REG-ADP-'+id+'-01',()=>assert.equal(authorizeAdmin({...request,...patch}),false));
