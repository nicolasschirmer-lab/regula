// Pure policy boundary; identity must originate from a qualified server-side verifier.
// Does not enable business routes or authenticate tokens.
export function authorize({identity,tenant,permission}={}){
 if(typeof tenant!=='string'||!tenant.trim()||typeof permission!=='string'||!permission.trim())return false;
 if(!identity||identity.verified!==true||identity.revoked!==false||typeof identity.subject!=='string'||!identity.subject.trim())return false;
 if(!Array.isArray(identity.memberships))return false;
 const matches=identity.memberships.filter(m=>m&&m.tenant===tenant);
 if(matches.length!==1)return false;
 const membership=matches[0];
 return membership.active===true&&Array.isArray(membership.permissions)&&membership.permissions.includes(permission);
}
