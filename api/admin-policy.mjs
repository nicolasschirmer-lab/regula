// Pure policy: identity must originate from the trusted server-side verifier.
// This is not a public endpoint; transactional revalidation is still required.
const delegable=new Set(['corpus:read','corpus:write']);
export function authorizeAdmin({identity,subject,tenant,action,permission=null}={}){
 if(identity?.verified!==true||identity.revoked!==false||typeof identity.subject!=='string'||!identity.subject.trim()||typeof subject!=='string'||!subject.trim()||subject===identity.subject||typeof tenant!=='string'||!tenant.trim()||!Array.isArray(identity.memberships))return false;
 const matches=identity.memberships.filter(m=>m?.tenant===tenant);
 if(matches.length!==1||matches[0].active!==true||!Array.isArray(matches[0].permissions))return false;
 const rights=matches[0].permissions;
 if(!rights.includes('membership:admin'))return false;
 // Lifecycle changes can reactivate privileged accounts: separate policy required.
 if(action!=='GRANT'&&action!=='REVOKE')return false;
 return delegable.has(permission)&&rights.includes(permission);
}
