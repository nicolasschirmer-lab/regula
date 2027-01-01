// Transport and membership repository are trusted server-side dependencies.
// No network endpoint or production credentials configured here.
export function createCitadelProvider({introspect,loadMemberships,now=Date.now}={}){
 if(typeof introspect!=='function'||typeof loadMemberships!=='function'||typeof now!=='function')throw new TypeError('Invalid provider configuration');
 return async function verify(token,{signal}={}){
  try{
   if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token)||signal?.aborted)return null;
   const response=await introspect(token,{signal});
   if(signal?.aborted||response?.status!==200)return null;
   const body=response.body,p=body?.principal;
   if(body?.version!==1||p?.central!==true||p.mfaVerified!==true||typeof p.subjectId!=='string'||!/^citadel:[a-f0-9]{64}$/.test(p.subjectId)||!Number.isSafeInteger(p.expiresAt)||p.expiresAt<=now())return null;
   const subject=p.subjectId,expiry=p.expiresAt;
   const memberships=await loadMemberships(subject,{signal});
   if(signal?.aborted||expiry<=now()||!Array.isArray(memberships))return null;
   return {verified:true,revoked:false,subject,memberships:structuredClone(memberships)};
  }catch{return null}
 };
}
