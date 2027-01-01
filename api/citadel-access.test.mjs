import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createCitadelAccess} from './citadel-access.mjs';
const subject='citadel:'+'b'.repeat(64),credential='a'.repeat(43);
const request={credential,tenant:'a',permission:'corpus:read'};
function setup(t,{status=200,mfa=true}={}){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec(readFileSync(new URL('./db/migrations/001_memberships.sql',import.meta.url),'utf8'));
 db.prepare('INSERT INTO tenant_membership VALUES (?,?,1)').run(subject,'a');
 db.prepare('INSERT INTO membership_permission VALUES (?,?,?)').run(subject,'a','corpus:read');
 const check=createCitadelAccess({db,transport:{endpoint:'https://citadel.example/v1/internal/session/introspect',serviceToken:'fixture',fetchImpl:async()=>new Response(JSON.stringify({version:1,principal:{subjectId:subject,central:true,mfaVerified:mfa,expiresAt:Date.now()+60000}}),{status,headers:{'content-type':'application/json'}})}});
 return {db,check};
}
test('REG-E2E-ALLOW-01',async t=>assert.deepEqual(await setup(t).check(request),{allowed:true,subject,tenant:'a'}));
test('REG-E2E-TENANT-01',async t=>assert.equal((await setup(t).check({...request,tenant:'b'})).allowed,false));
test('REG-E2E-PERMISSION-01',async t=>assert.equal((await setup(t).check({...request,permission:'corpus:write'})).allowed,false));
test('REG-E2E-REVOKE-01',async t=>{const {db,check}=setup(t);assert.equal((await check(request)).allowed,true);db.exec('UPDATE tenant_membership SET active=0');assert.equal((await check(request)).allowed,false)});
test('REG-E2E-MFA-01',async t=>assert.equal((await setup(t,{mfa:false}).check(request)).allowed,false));
test('REG-E2E-OFFLINE-01',async t=>assert.equal((await setup(t,{status:503}).check(request)).allowed,false));
test('REG-E2E-STORE-01',async t=>{const {db,check}=setup(t);db.exec('DROP TABLE membership_permission');assert.equal((await check(request)).allowed,false)});
