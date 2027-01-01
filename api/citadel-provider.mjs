// Transport and membership repository are trusted server-side dependencies.
// No network endpoint or production credentials configured here.
function exactKeys(value,keys){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
}
export function createCitadelProvider({introspect,loadMemberships,now=Date.now}={}){
 if(typeof introspect!=='function'||typeof loadMemberships!=='function'||typeof now!=='function')throw new TypeError('Invalid provider configuration');
 return async function verify(token,{signal}={}){
  try{
   if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token)||signal?.aborted)return null;
   const response=await introspect(token,{signal});
   if(signal?.aborted||response?.status!==200)return null;
   const body=response.body,p=body?.principal;
   if(!exactKeys(body,['version','principal'])||!exactKeys(p,['subjectId','central','mfaVerified','expiresAt']))return null;
   const current=now();
   if(!Number.isSafeInteger(current)||current<0)return null;
   if(body?.version!==1||p?.central!==true||p.mfaVerified!==true||typeof p.subjectId!=='string'||!/^citadel:[a-f0-9]{64}$/.test(p.subjectId)||!Number.isSafeInteger(p.expiresAt)||p.expiresAt<=current)return null;
   const subject=p.subjectId,expiry=p.expiresAt;
   const memberships=await loadMemberships(subject,{signal});
   const checkedAt=now();
   if(!Number.isSafeInteger(checkedAt)||checkedAt<current||signal?.aborted||expiry<=checkedAt||!Array.isArray(memberships))return null;
   return {verified:true,revoked:false,subject,memberships:structuredClone(memberships)};
  }catch{return null}
 };
}
