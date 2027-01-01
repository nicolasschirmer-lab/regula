// Dedicated server-side SQLite connection; caller owns lifecycle and migrations.
export function createMembershipStore(db){
 if(!db||typeof db.prepare!=='function')throw new TypeError('Invalid database');
 const query=db.prepare(`SELECT m.tenant,m.active,p.permission FROM tenant_membership m
 LEFT JOIN membership_permission p ON p.subject=m.subject AND p.tenant=m.tenant
 WHERE m.subject=? ORDER BY m.tenant,p.permission LIMIT 10001`);
 return async function loadMemberships(subject,{signal}={}){
  if(typeof subject!=='string'||!subject.trim()||subject.length>256||signal?.aborted)throw Error('MEMBERSHIP_DENIED');
  try{
   const rows=query.all(subject);
   if(rows.length>10000||signal?.aborted)throw Error('denied');
   const result=new Map();
   for(const row of rows){
    if(!result.has(row.tenant))result.set(row.tenant,{tenant:row.tenant,active:row.active===1,permissions:[]});
    if(row.permission!==null)result.get(row.tenant).permissions.push(row.permission);
   }
   return [...result.values()];
  }catch{throw Error('MEMBERSHIP_UNAVAILABLE')}
 };
}
