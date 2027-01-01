// Trusted server configuration only. No endpoint or secret supplied by callers.
export function createCitadelTransport({endpoint,serviceToken,fetchImpl=fetch,timeoutMs=1000}={}){
 const url=new URL(endpoint);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/v1/internal/session/introspect'||typeof serviceToken!=='string'||!/^[A-Za-z0-9._~+/-]{1,4096}={0,2}$/.test(serviceToken)||!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>5000)throw new TypeError('Invalid transport configuration');
 const target=url.href;
 return async function introspect(token,{signal}={}){
  if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token)||signal?.aborted)return null;
  const deadline=AbortSignal.timeout(timeoutMs);
  const combined=signal?AbortSignal.any([signal,deadline]):deadline;
  try{
   const response=await fetchImpl(target,{method:'POST',redirect:'error',cache:'no-store',signal:combined,headers:{authorization:'Bearer '+serviceToken,'content-type':'application/json',accept:'application/json'},body:JSON.stringify({token})});
   if(response.status!==200||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')){await response.body?.cancel();return null}
   const reader=response.body.getReader(),chunks=[];let total=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>8192){await reader.cancel();return null}chunks.push(value)}}finally{reader.releaseLock()}
   if(combined.aborted)return null;
   return {status:200,body:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))};
  }catch{return null}
 };
}
