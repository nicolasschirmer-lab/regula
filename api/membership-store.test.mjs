import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createMembershipStore} from './membership-store.mjs';
function setup(t){const db=new DatabaseSync(':memory:');t.after(()=>db.close());db.exec(readFileSync(new URL('./db/migrations/001_memberships.sql',import.meta.url),'utf8'));db.exec("INSERT INTO tenant_membership VALUES ('alice','a',1),('bob','b',1),('alice','c',0); INSERT INTO membership_permission VALUES ('alice','a','read'),('bob','b','write')");return db}
test('REG-MEM-ISOLATION-01',async t=>{const load=createMembershipStore(setup(t));assert.deepEqual(await load('alice'),[{tenant:'a',active:true,permissions:['read']},{tenant:'c',active:false,permissions:[]}]);assert.deepEqual(await load("alice' OR 1=1 --"),[]);assert.deepEqual(await load('unknown'),[])});
test('REG-MEM-UNIQUE-01',t=>{const db=setup(t);assert.throws(()=>db.exec("INSERT INTO tenant_membership VALUES ('alice','a',1)"));assert.throws(()=>db.exec("INSERT INTO membership_permission VALUES ('alice','a','read')"))});
test('REG-MEM-FK-01',t=>{const db=setup(t);assert.throws(()=>db.exec("INSERT INTO membership_permission VALUES ('alice','b','read')"));db.exec("DELETE FROM tenant_membership WHERE subject='alice' AND tenant='a'");assert.equal(db.prepare("SELECT count(*) AS n FROM membership_permission WHERE subject='alice'").get().n,0)});
test('REG-MEM-ACTIVE-01',t=>{const db=setup(t);assert.throws(()=>db.exec("INSERT INTO tenant_membership VALUES ('alice','d',2)"))});
test('REG-MEM-UNAVAILABLE-01',async t=>{const db=setup(t),load=createMembershipStore(db);db.exec('DROP TABLE membership_permission');await assert.rejects(load('alice'),/MEMBERSHIP_UNAVAILABLE/)});
