import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createMembershipAdmin} from './membership-admin.mjs';
function setup(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const file of ['001_memberships.sql','002_membership_audit.sql'])db.exec(readFileSync(new URL('./db/migrations/'+file,import.meta.url),'utf8'));
 const admin=createMembershipAdmin(db,{now:()=>1234});
 const change=(action,permission=null,patch={})=>admin({actor:'admin',subject:'alice',tenant:'a',action,permission,...patch});
 return {db,change};
}
test('REG-ADM-LIFECYCLE-01',t=>{const {db,change}=setup(t);change('ACTIVATE');change('GRANT','read');change('REVOKE','read');change('DEACTIVATE');assert.equal(db.prepare('SELECT active FROM tenant_membership').get().active,0);assert.equal(db.prepare('SELECT count(*) n FROM membership_permission').get().n,0);assert.deepEqual(db.prepare('SELECT action FROM membership_audit ORDER BY id').all().map(r=>r.action),['ACTIVATE','GRANT','REVOKE','DEACTIVATE'])});
test('REG-ADM-ROLLBACK-01',t=>{const {db,change}=setup(t);db.exec("CREATE TRIGGER reject_audit BEFORE INSERT ON membership_audit BEGIN SELECT RAISE(ABORT,'failure'); END");assert.throws(()=>change('ACTIVATE'),/MEMBERSHIP_CHANGE_FAILED/);assert.equal(db.prepare('SELECT count(*) n FROM tenant_membership').get().n,0)});
test('REG-ADM-AUDIT-01',t=>{const {db,change}=setup(t);change('ACTIVATE');const r=db.prepare('SELECT * FROM membership_audit').get();assert.equal(r.actor,'admin');assert.equal(r.subject,'alice');assert.equal(r.tenant,'a');assert.equal(r.occurred_at,1234);assert.throws(()=>db.exec("UPDATE membership_audit SET actor='other'"));assert.throws(()=>db.exec('DELETE FROM membership_audit'))});
test('REG-ADM-INACTIVE-01',t=>{const {db,change}=setup(t);change('ACTIVATE');change('DEACTIVATE');assert.throws(()=>change('GRANT','read'));assert.equal(db.prepare('SELECT count(*) n FROM membership_permission').get().n,0)});
test('REG-ADM-VALIDATION-01',t=>{const {db,change}=setup(t);assert.throws(()=>change('GRANT'));assert.throws(()=>change('ACTIVATE','read'));assert.throws(()=>change('ACTIVATE',null,{actor:''}));assert.equal(db.prepare('SELECT count(*) n FROM membership_audit').get().n,0)});
test('REG-ADM-TENANT-01',t=>{const {db,change}=setup(t);change('ACTIVATE');change('ACTIVATE',null,{tenant:'b'});change('GRANT','read');change('GRANT','write',{tenant:'b'});change('REVOKE','read');assert.deepEqual(db.prepare('SELECT tenant,permission FROM membership_permission').all().map(r=>[r.tenant,r.permission]),[['b','write']])});
