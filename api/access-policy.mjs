import {createIdentityAdapter} from './identity-adapter.mjs';
import {authorize} from './authorization.mjs';
// Internal policy only; no HTTP routes enabled. Permission is selected by server code.
export function createAccessPolicy(provider){
 const resolveIdentity=createIdentityAdapter(provider);
 return async function checkAccess({credential,tenant,permission}={}){
  try{
   const identity=await resolveIdentity(credential);
   if(!identity)return Object.freeze({allowed:false,reason:'UNAUTHENTICATED'});
   if(!authorize({identity,tenant,permission}))return Object.freeze({allowed:false,reason:'FORBIDDEN'});
   return Object.freeze({allowed:true,subject:identity.subject,tenant});
  }catch{return Object.freeze({allowed:false,reason:'FORBIDDEN'})}
 };
}
