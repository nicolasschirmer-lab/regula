// Internal repository only. Not an authorization boundary or public endpoint.
// Caller must authenticate and authorize actor for the exact tenant and action.
export function createMembershipAdmin(db,{now=Date.now}={}){
 const lookup=db.prepare('SELECT active FROM tenant_membership WHERE subject=? AND tenant=?');
 const activate=db.prepare('INSERT INTO tenant_membership(subject,tenant,active) VALUES (?,?,1) ON CONFLICT(subject,tenant) DO UPDATE SET active=1');
 const deactivate=db.prepare('UPDATE tenant_membership SET active=0 WHERE subject=? AND tenant=?');
 const grant=db.prepare('INSERT INTO membership_permission VALUES (?,?,?) ON CONFLICT DO NOTHING');
 const revoke=db.prepare('DELETE FROM membership_permission WHERE subject=? AND tenant=? AND permission=?');
 const audit=db.prepare('INSERT INTO membership_audit(actor,subject,tenant,action,permission,occurred_at) VALUES (?,?,?,?,?,?)');
 const valid=(v,n)=>typeof v==='string'&&v.length<=n&&v.trim()===v&&v.length>0;
 return function change({actor,subject,tenant,action,permission=null}={}){
  const scoped=action==='GRANT'||action==='REVOKE';
  if(!valid(actor,256)||!valid(subject,256)||!valid(tenant,128)||!['ACTIVATE','DEACTIVATE','GRANT','REVOKE'].includes(action)||(scoped?!valid(permission,128):permission!==null))throw Error('INVALID_CHANGE');
  const at=now();if(!Number.isSafeInteger(at)||at<0)throw Error('INVALID_CLOCK');
  let started=false;
  try{
   db.exec('BEGIN IMMEDIATE');started=true;
   const existing=lookup.get(subject,tenant);
   if(action!=='ACTIVATE'&&!existing)throw Error('missing');
   if(action==='GRANT'&&existing.active!==1)throw Error('inactive');
   if(action==='ACTIVATE')activate.run(subject,tenant);
   else if(action==='DEACTIVATE')deactivate.run(subject,tenant);
   else if(action==='GRANT')grant.run(subject,tenant,permission);
   else revoke.run(subject,tenant,permission);
   audit.run(actor,subject,tenant,action,permission,at);
   db.exec('COMMIT');started=false;
   return Object.freeze({recorded:true});
  }catch{
   if(started){try{db.exec('ROLLBACK')}catch{}}
   throw Error('MEMBERSHIP_CHANGE_FAILED');
  }
 };
}
