export interface Env {
  DB: D1Database;
  DOCUMENTS: R2Bucket;
  ADMIN_API_KEY: string;
}
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","access-control-allow-origin":"*","access-control-allow-headers":"content-type,authorization","access-control-allow-methods":"GET,POST,OPTIONS"}});
export default {
 async fetch(request:Request,env:Env):Promise<Response>{
  const url=new URL(request.url);
  if(request.method==="OPTIONS") return new Response(null,{headers:{"access-control-allow-origin":"*","access-control-allow-headers":"content-type,authorization","access-control-allow-methods":"GET,POST,OPTIONS"}});
  if(url.pathname==="/api/health") return json({ok:true,service:"starlive-credit-api",version:"0.1.0"});
  if(url.pathname==="/api/applications"&&request.method==="POST"){
   try{
    const body=await request.json() as Record<string,unknown>;
    const required=["applicantType","applicantName","requestedLimit","channel"];
    for(const key of required) if(!body[key]) return json({error:`Missing field: ${key}`},400);
    const id=crypto.randomUUID(); const ref="CR-"+new Date().getFullYear()+"-"+id.slice(0,8).toUpperCase();
    await env.DB.prepare("INSERT INTO credit_applications (id, reference_no, applicant_type, applicant_name, requested_limit, channel, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'RECEIVED', datetime('now'))")
      .bind(id,ref,String(body.applicantType),String(body.applicantName),Number(body.requestedLimit),String(body.channel)).run();
    return json({id,referenceNo:ref,status:"RECEIVED"},201);
   }catch{return json({error:"Invalid application payload"},400);}
  }
  if(url.pathname.startsWith("/api/applications/")&&request.method==="GET"){
   const ref=decodeURIComponent(url.pathname.split("/").pop()||"");
   const row=await env.DB.prepare("SELECT reference_no, applicant_name, status, created_at FROM credit_applications WHERE reference_no=?").bind(ref).first();
   return row?json(row):json({error:"Application not found"},404);
  }
  if(url.pathname==="/api/admin/applications"&&request.method==="GET"){
   if(!env.ADMIN_API_KEY||request.headers.get("authorization")!==`Bearer ${env.ADMIN_API_KEY}`) return json({error:"Unauthorized"},401);
   const rows=await env.DB.prepare("SELECT * FROM credit_applications ORDER BY created_at DESC LIMIT 200").all();
   return json(rows.results);
  }
  return json({error:"Not found"},404);
 }
};