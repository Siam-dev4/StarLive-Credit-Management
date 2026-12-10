export interface Env {
  DB: D1Database;
  BOOTSTRAP_TOKEN: string;
  ALLOWED_ORIGINS?: string;
}
type Role = "customer" | "accounting" | "sales" | "executive" | "superadmin";
const roles: Role[] = ["customer","accounting","sales","executive","superadmin"];
const cors = (origin: string, allowed: string[]) => ({
  "access-control-allow-origin": allowed.includes(origin) ? origin : allowed[0],
  "access-control-allow-headers": "content-type,authorization",
  "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "vary": "Origin"
});
const json = (data: unknown, status=200, origin="https://starlive-credit-management.wewill-dev4.workers.dev", allowed=["https://starlive-credit-management.wewill-dev4.workers.dev"]) =>
  new Response(JSON.stringify(data), {status, headers: {...cors(origin,allowed), "content-type":"application/json; charset=utf-8", "cache-control":"no-store"}});
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const random = (n:number) => crypto.getRandomValues(new Uint8Array(n));
const digest = async (s:string) => b64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));
async function passwordHash(password:string, salt:string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return b64(new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",salt:unb64(salt),iterations:310000,hash:"SHA-256"},key,256)));
}
async function recordAudit(env:Env, actor:string|null, action:string, targetType:string, targetId:string|null, details?:unknown) {
  await env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,target_type,target_id,details) VALUES (?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),actor,action,targetType,targetId,details?JSON.stringify(details):null).run();
}
async function sessionUser(request:Request, env:Env) {
  const token=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
  if(!token) return null;
  const tokenHash=await digest(token);
  return await env.DB.prepare("SELECT u.id,u.email,u.display_name,u.role,u.active FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>datetime('now') AND u.active=1")
    .bind(tokenHash).first<{id:string,email:string,display_name:string,role:Role,active:number}>();
}
async function requireAdmin(request:Request,env:Env) {
  const user=await sessionUser(request,env);
  return user?.role==="superadmin" ? user : null;
}
export default {
 async fetch(request:Request,env:Env):Promise<Response>{
  const url=new URL(request.url);
  const origin=request.headers.get("origin")||"https://starlive-credit-management.wewill-dev4.workers.dev";
  const allowed=(env.ALLOWED_ORIGINS||"https://starlive-credit-management.wewill-dev4.workers.dev").split(",").map(v=>v.trim()).filter(Boolean);
  const response=(data:unknown,status=200)=>json(data,status,origin,allowed);
  if(request.headers.has("origin")&&!allowed.includes(origin)) return new Response("Origin not allowed",{status:403});
  if(request.method==="OPTIONS") return new Response(null,{headers:cors(origin,allowed)});
  if(url.pathname==="/api/health") return response({ok:true,service:"starlive-credit-api",auth:"enabled"},200,origin);

  if(url.pathname==="/api/auth/bootstrap"&&request.method==="POST"){
   try {
    const body=await request.json() as Record<string,unknown>;
    if(!env.BOOTSTRAP_TOKEN || body.bootstrapToken!==env.BOOTSTRAP_TOKEN) return response({error:"Invalid setup token"},403,origin);
    const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first<{n:number}>();
    if((count?.n||0)>0) return response({error:"Bootstrap is closed"},409,origin);
    const email=String(body.email||"").trim().toLowerCase(), password=String(body.password||""), name=String(body.displayName||"Super Admin").trim();
    if(email!=="siamhrbp@siamhrbp.com" || password.length<14 || password.length>128) return response({error:"Use the authorized admin email and a password of at least 14 characters"},400,origin);
    const salt=b64(random(16)), hash=await passwordHash(password,salt), id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO users(id,email,display_name,role,password_salt,password_hash,active) VALUES(?,?,?,'superadmin',?,?,1)")
      .bind(id,email,name,salt,hash).run();
    await recordAudit(env,id,"BOOTSTRAP_SUPERADMIN","user",id);
    return response({ok:true,message:"Super Admin created. Bootstrap is now permanently closed."},201,origin);
   } catch { return response({error:"Bootstrap failed"},400,origin); }
  }


  if(url.pathname==="/api/auth/register"&&request.method==="POST"){
   try{
    const body=await request.json() as Record<string,unknown>;
    const email=String(body.email||"").trim().toLowerCase(), password=String(body.password||""), name=String(body.displayName||"").trim();
    if(!email.includes("@")||password.length<12||password.length>128||name.length<2||name.length>120) return response({error:"กรุณาตรวจสอบชื่อ อีเมล และรหัสผ่าน (อย่างน้อย 12 ตัวอักษร)"},400);
    const exists=await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    if(exists) return response({error:"อีเมลนี้ลงทะเบียนแล้ว"},409);
    const salt=b64(random(16)),hash=await passwordHash(password,salt),id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO users(id,email,display_name,role,password_salt,password_hash,active,approval_status) VALUES(?,?,?,'customer',?,?,0,'PENDING')").bind(id,email,name,salt,hash).run();
    await recordAudit(env,null,"REGISTER_PENDING","user",id,{email});
    return response({ok:true,status:"PENDING",message:"ส่งคำขอลงทะเบียนแล้ว กรุณารอ Super Admin อนุมัติบัญชี"},201);
   }catch{return response({error:"ไม่สามารถลงทะเบียนได้"},400);}
  }

  if(url.pathname==="/api/auth/login"&&request.method==="POST"){
   try {
    const body=await request.json() as Record<string,unknown>;
    const email=String(body.email||"").trim().toLowerCase(), password=String(body.password||"");
    const row=await env.DB.prepare("SELECT id,email,display_name,role,password_salt,password_hash,active FROM users WHERE email=?").bind(email)
      .first<{id:string,email:string,display_name:string,role:Role,password_salt:string,password_hash:string,active:number}>();
    if(!row) return response({error:"Invalid email or password"},401);
    if(!row.active) return response({error:"บัญชีนี้ยังไม่ได้รับอนุมัติหรือถูกระงับ กรุณาติดต่อ Super Admin"},403);
    const hash=await passwordHash(password,row.password_salt);
    if(hash!==row.password_hash) return response({error:"Invalid email or password"},401,origin);
    const token=b64(random(32)), tokenHash=await digest(token);
    await env.DB.prepare("INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+8 hours'))").bind(tokenHash,row.id).run();
    await recordAudit(env,row.id,"LOGIN","session",null);
    return response({token,expiresIn:28800,user:{id:row.id,email:row.email,name:row.display_name,role:row.role}},200,origin);
   } catch { return response({error:"Login failed"},400,origin); }
  }

  if(url.pathname==="/api/auth/me"&&request.method==="GET"){
   const user=await sessionUser(request,env);
   return user?json({user:{id:user.id,email:user.email,name:user.display_name,role:user.role}},200,origin):json({error:"Unauthorized"},401,origin);
  }
  if(url.pathname==="/api/auth/logout"&&request.method==="POST"){
   const token=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
   if(token) await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash=?").bind(await digest(token)).run();
   return response({ok:true},200,origin);
  }


  if(url.pathname==="/api/admin/pending-users"&&request.method==="GET"){
   const actor=await requireAdmin(request,env); if(!actor) return response({error:"Forbidden"},403);
   const rows=await env.DB.prepare("SELECT id,email,display_name AS name,created_at FROM users WHERE approval_status='PENDING' ORDER BY created_at").all();
   return response(rows.results);
  }
  if(url.pathname.startsWith("/api/admin/users/")&&url.pathname.endsWith("/approve")&&request.method==="POST"){
   const actor=await requireAdmin(request,env); if(!actor) return response({error:"Forbidden"},403);
   try{
    const id=decodeURIComponent(url.pathname.split("/")[4]), body=await request.json() as Record<string,unknown>;
    const role=String(body.role||"");
    if(!["customer","accounting","sales","executive"].includes(role)) return response({error:"เลือกประเภทบัญชีไม่ถูกต้อง"},400);
    const result=await env.DB.prepare("UPDATE users SET role=?,active=1,approval_status='APPROVED',approved_by=?,approved_at=datetime('now') WHERE id=? AND approval_status='PENDING'").bind(role,actor.id,id).run();
    if(!result.meta.changes) return response({error:"ไม่พบคำขอที่รออนุมัติ"},404);
    await recordAudit(env,actor.id,"APPROVE_USER","user",id,{role});
    return response({ok:true,role});
   }catch{return response({error:"ไม่สามารถอนุมัติบัญชีได้"},400);}
  }

  if(url.pathname==="/api/admin/users"&&request.method==="GET"){
   const actor=await requireAdmin(request,env); if(!actor) return response({error:"Forbidden"},403,origin);
   const rows=await env.DB.prepare("SELECT id,email,display_name AS name,role,active,approval_status,created_at FROM users ORDER BY created_at").all();
   return response(rows.results,200,origin);
  }
  if(url.pathname==="/api/admin/users"&&request.method==="POST"){
   const actor=await requireAdmin(request,env); if(!actor) return response({error:"Forbidden"},403,origin);
   try{
    const b=await request.json() as Record<string,unknown>, email=String(b.email||"").trim().toLowerCase(), password=String(b.password||""), role=String(b.role||"sales") as Role;
    if(!email.includes("@")||!roles.includes(role)||password.length<14) return response({error:"Invalid user data; password must be at least 14 characters"},400,origin);
    const salt=b64(random(16)),hash=await passwordHash(password,salt),id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO users(id,email,display_name,role,password_salt,password_hash,active,approval_status) VALUES(?,?,?,?,?,?,1,'APPROVED')")
      .bind(id,email,String(b.name||email),role,salt,hash).run();
    await recordAudit(env,actor.id,"CREATE_USER","user",id,{email,role});
    return response({id,email,role},201,origin);
   }catch{return response({error:"Unable to create user"},400,origin);}
  }
  const userMatch=url.pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
  if(userMatch&&request.method==="PATCH"){
   const actor=await requireAdmin(request,env); if(!actor) return response({error:"Forbidden"},403,origin);
   try{
    const id=decodeURIComponent(userMatch[1]),b=await request.json() as Record<string,unknown>;
    const current=await env.DB.prepare("SELECT id,role,active FROM users WHERE id=?").bind(id).first<{id:string,role:Role,active:number}>();
    if(!current) return response({error:"User not found"},404,origin);
    const nextRole=(b.role??current.role) as Role, nextActive=b.active===undefined?current.active:(b.active?1:0);
    if(!roles.includes(nextRole)) return response({error:"Invalid role"},400,origin);
    if(current.role==="superadmin"&&(nextRole!=="superadmin"||!nextActive)){
      const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role='superadmin' AND active=1").first<{n:number}>();
      if((count?.n||0)<=1) return response({error:"Cannot disable or demote the last active Super Admin"},409,origin);
    }
    await env.DB.prepare("UPDATE users SET display_name=?,email=?,role=?,active=? WHERE id=?")
      .bind(String(b.name??""),String(b.email??""),nextRole,nextActive,id).run();
    if(typeof b.password==="string"&&b.password.length>=14){
      const salt=b64(random(16)),hash=await passwordHash(b.password,salt);
      await env.DB.prepare("UPDATE users SET password_salt=?,password_hash=? WHERE id=?").bind(salt,hash,id).run();
    }
    await recordAudit(env,actor.id,"UPDATE_USER","user",id,{role:nextRole,active:nextActive});
    return response({ok:true},200,origin);
   }catch{return response({error:"Unable to update user"},400,origin);}
  }
  if(userMatch&&request.method==="DELETE"){
   const actor=await requireAdmin(request,env); if(!actor) return response({error:"Forbidden"},403,origin);
   const id=decodeURIComponent(userMatch[1]);
   if(id===actor.id) return response({error:"Cannot delete your own account"},409,origin);
   const target=await env.DB.prepare("SELECT role FROM users WHERE id=?").bind(id).first<{role:Role}>();
   if(!target) return response({error:"User not found"},404,origin);
   if(target.role==="superadmin"){
    const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role='superadmin' AND active=1").first<{n:number}>();
    if((count?.n||0)<=1) return response({error:"Cannot delete the last active Super Admin"},409,origin);
   }
   await env.DB.prepare("DELETE FROM users WHERE id=?").bind(id).run();
   await recordAudit(env,actor.id,"DELETE_USER","user",id);
   return response({ok:true},200,origin);
  }

  if(url.pathname==="/api/applications"&&request.method==="POST"){
   try{
    const body=await request.json() as Record<string,unknown>;
    for(const key of ["applicantType","applicantName","requestedLimit","channel"]) if(!body[key]) return response({error:`Missing field: ${key}`},400,origin);
    const id=crypto.randomUUID(),ref="CR-"+new Date().getFullYear()+"-"+id.slice(0,8).toUpperCase();
    await env.DB.prepare("INSERT INTO credit_applications (id,reference_no,applicant_type,applicant_name,requested_limit,channel,status,created_at) VALUES(?,?,?,?,?,?,'RECEIVED',datetime('now'))")
      .bind(id,ref,String(body.applicantType),String(body.applicantName),Number(body.requestedLimit),String(body.channel)).run();
    return response({id,referenceNo:ref,status:"RECEIVED"},201,origin);
   }catch{return response({error:"Invalid application payload"},400,origin);}
  }
  if(url.pathname.startsWith("/api/applications/")&&request.method==="GET"){
   const ref=decodeURIComponent(url.pathname.split("/").pop()||"");
   const row=await env.DB.prepare("SELECT reference_no,applicant_name,status,created_at FROM credit_applications WHERE reference_no=?").bind(ref).first();
   return row?json(row,200,origin):json({error:"Application not found"},404,origin);
  }
  if(url.pathname==="/api/admin/applications"&&request.method==="GET"){
   const actor=await requireAdmin(request,env); if(!actor) return response({error:"Forbidden"},403,origin);
   const rows=await env.DB.prepare("SELECT * FROM credit_applications ORDER BY created_at DESC LIMIT 200").all();
   return response(rows.results,200,origin);
  }
  return response({error:"Not found"},404,origin);
 }
};
