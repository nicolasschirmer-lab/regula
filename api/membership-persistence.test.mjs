import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createMembershipStore} from './membership-store.mjs';
test('REG-PERSIST-REOPEN-01',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'regula-membership-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'membership.sqlite');
 let db=new DatabaseSync(file);
 try{
  db.exec(readFileSync(new URL('./db/migrations/001_memberships.sql',import.meta.url),'utf8'));
  db.exec("INSERT INTO tenant_membership VALUES ('alice','a',1),('bob','b',1); INSERT INTO membership_permission VALUES ('alice','a','read'),('bob','b','write')");
 }finally{db.close()}
 db=new DatabaseSync(file);
 try{
  const load=createMembershipStore(db);
  assert.deepEqual(await load('alice'),[{tenant:'a',active:true,permissions:['read']}]);
  db.exec("UPDATE tenant_membership SET active=0 WHERE subject='alice'");
 }finally{db.close()}
 db=new DatabaseSync(file);
 try{
  const load=createMembershipStore(db);
  assert.deepEqual(await load('alice'),[{tenant:'a',active:false,permissions:['read']}]);
  assert.deepEqual(await load('bob'),[{tenant:'b',active:true,permissions:['write']}]);
 }finally{db.close()}
});
