import {createServer} from 'node:http';
export function createApi(){
 return createServer({maxHeaderSize:8192,requestTimeout:5000,headersTimeout:5000},(req,res)=>{
 const send=(status,body)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(body));};
 if(req.method!=='GET')return send(405,{error:'METHOD_NOT_ALLOWED'});
 if(req.url==='/health/live')return send(200,{status:'alive'});
 if(req.url==='/api/v1/capabilities')return send(200,{apiVersion:'1',businessEnabled:false,authenticationReady:false});
 if(req.url?.startsWith('/api/v1/'))return send(403,{error:'BUSINESS_DISABLED'});
 return send(404,{error:'NOT_FOUND'});
 });
}
