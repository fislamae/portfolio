const ALLOWED = new Set(["pdf","jpg","jpeg","png","doc","docx","xls","xlsx","ppt","pptx","txt"]);
const MAX_BYTES = 25 * 1024 * 1024;
const ORIGIN = "https://fislamae.github.io";
function response(body,status=200,origin=ORIGIN,extra={}) {
  return new Response(body,{status,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Authorization,Content-Type","Vary":"Origin",...extra}});
}
function json(data,status=200,origin=ORIGIN){return response(JSON.stringify(data),status,origin,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});}
function safeName(name){return (name||"document").normalize("NFKC").replace(/[^a-zA-Z0-9._ -]/g,"_").replace(/\s+/g," ").slice(0,120)||"document";}
function authorized(request,env){const token=(request.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");return !!env.ADMIN_PASSWORD && token.length>0 && token===env.ADMIN_PASSWORD;}
export default {
 async fetch(request,env){
  const origin=request.headers.get("Origin")||"";
  if(origin!==ORIGIN)return new Response("Forbidden origin",{status:403});
  if(request.method==="OPTIONS")return response(null,204,ORIGIN);
  const url=new URL(request.url),path=url.pathname;
  if(!authorized(request,env))return json({error:"Unauthorized"},401);
  if(path==="/api/upload"&&request.method==="POST"){
   const form=await request.formData(),file=form.get("file");
   if(!file||typeof file==="string")return json({error:"No file received"},400);
   const name=safeName(file.name),ext=name.split(".").pop().toLowerCase();
   if(!ALLOWED.has(ext))return json({error:"File type not allowed"},415);
   if(file.size>MAX_BYTES)return json({error:"File exceeds 25 MB limit"},413);
   const key=Date.now()+"-"+crypto.randomUUID()+"-"+name;
   await env.DOCS.put(key,file.stream(),{httpMetadata:{contentType:file.type||"application/octet-stream",contentDisposition:"attachment; filename=\""+name.replace(/["\\]/g,"_")+"\""},customMetadata:{originalName:name,uploaded:new Date().toISOString()}});
   return json({ok:true,name,key});
  }
  if(path==="/api/files"&&request.method==="GET"){
   const listed=await env.DOCS.list({limit:500});
   return json({files:listed.objects.map(o=>({key:o.key,name:o.customMetadata?.originalName||o.key,size:o.size,uploaded:o.customMetadata?.uploaded||o.uploaded})).sort((a,b)=>b.uploaded.localeCompare(a.uploaded))});
  }
  if(path==="/api/download"&&request.method==="GET"){
   const key=url.searchParams.get("key");if(!key||key.includes(".."))return json({error:"Invalid file key"},400);
   const object=await env.DOCS.get(key);if(!object)return json({error:"File not found"},404);
   return new Response(object.body,{headers:{"Access-Control-Allow-Origin":ORIGIN,"Vary":"Origin","Content-Type":object.httpMetadata?.contentType||"application/octet-stream","Content-Disposition":object.httpMetadata?.contentDisposition||"attachment","Cache-Control":"private, no-store"}});
  }
  return json({error:"Not found"},404);
 }
};