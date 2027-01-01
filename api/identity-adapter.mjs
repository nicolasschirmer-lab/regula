// Server-side integration boundary only. No provider is configured by default.
export function createIdentityAdapter({verify,timeoutMs=1000}={}){
 if(typeof verify!=='function'||!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>5000)throw new TypeError('Invalid identity provider configuration');
 return async function resolveIdentity(credential){
  if(typeof credential!=='string'||!credential.trim()||credential.length>16384)return null;
  const controller=new AbortController();
  let timer;
  try{
   const identity=await Promise.race([
    Promise.resolve().then(()=>verify(credential,{signal:controller.signal})),
    new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(null)},timeoutMs)})
   ]);
   if(!identity||identity.verified!==true||identity.revoked!==false||typeof identity.subject!=='string'||!identity.subject.trim()||!Array.isArray(identity.memberships))return null;
   return structuredClone(identity);
  }catch{return null}
  finally{clearTimeout(timer)}
 }
}
