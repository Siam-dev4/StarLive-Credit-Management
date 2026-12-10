import { useMemo, useState } from "react";
import CustomerPortal from "./CustomerPortal";
import { Activity, BadgeCheck, Banknote, Building2, ChevronDown, ClipboardList, FileCheck2, FileText, Gauge, Handshake, LayoutDashboard, Menu, Plus, Search, Settings, ShieldCheck, Store, Users, WalletCards, X } from "lucide-react";

type View = "overview" | "applications" | "customers" | "scoring" | "approvals" | "credit" | "documents" | "collections" | "policy";
type Applicant = { id:string; name:string; type:string; channel:string; amount:number; status:string; date:string; tier:string };
const seed:Applicant[] = [
 {id:"CR-2026-0001",name:"บริษัท ตัวอย่าง เทรดดิ้ง จำกัด",type:"นิติบุคคล",channel:"Online",amount:250000,status:"รอตรวจสอบเอกสาร",date:"10 ธ.ค. 2569",tier:"—"},
 {id:"CR-2026-0002",name:"ร้านค้าตัวอย่าง",type:"บุคคลธรรมดา",channel:"พนักงานขาย",amount:80000,status:"รอประเมินเครดิต",date:"09 ธ.ค. 2569",tier:"C"},
 {id:"CR-2026-0003",name:"บริษัท สยาม ซัพพลาย จำกัด",type:"นิติบุคคล",channel:"พนักงานขาย",amount:150000,status:"รออนุมัติ",date:"08 ธ.ค. 2569",tier:"B"}
];
const nav:{id:View;label:string;icon:any;group:string}[] = [
 {id:"overview",label:"ภาพรวม",icon:LayoutDashboard,group:"WORKSPACE"},
 {id:"applications",label:"ทะเบียนคำขอเครดิต",icon:ClipboardList,group:"WORKSPACE"},
 {id:"customers",label:"ข้อมูลลูกค้า",icon:Users,group:"WORKSPACE"},
 {id:"scoring",label:"ประเมิน Credit Scoring",icon:Gauge,group:"CREDIT OPERATIONS"},
 {id:"approvals",label:"อนุมัติวงเงิน",icon:BadgeCheck,group:"CREDIT OPERATIONS"},
 {id:"credit",label:"ควบคุมวงเงิน / ออเดอร์",icon:WalletCards,group:"CREDIT OPERATIONS"},
 {id:"documents",label:"คลังเอกสาร",icon:FileText,group:"DOCUMENTS"},
 {id:"collections",label:"วางบิลและติดตามหนี้",icon:Banknote,group:"DOCUMENTS"},
 {id:"policy",label:"ตั้งค่านโยบายเครดิต",icon:Settings,group:"ADMINISTRATION"}
];
const money=(n:number)=>new Intl.NumberFormat("th-TH",{style:"currency",currency:"THB",maximumFractionDigits:0}).format(n);
export default function App(){
 const [portal,setPortal]=useState(false); const [view,setView]=useState<View>("overview"); const [mobile,setMobile]=useState(false); const [query,setQuery]=useState(""); const [showApply,setShowApply]=useState(false); const [applicants,setApplicants]=useState(seed);
 const filtered=useMemo(()=>applicants.filter(a=>(a.id+a.name+a.status).toLowerCase().includes(query.toLowerCase())),[applicants,query]);
 const title=nav.find(n=>n.id===view)?.label??"ภาพรวม";
 if(portal) return <CustomerPortal onBack={()=>setPortal(false)}/>;
 const create=(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);const next:Applicant={id:"CR-2026-"+String(applicants.length+1).padStart(4,"0"),name:String(f.get("name")),type:String(f.get("type")),channel:"Online",amount:Number(f.get("amount")),status:"รับคำขอแล้ว",date:new Date().toLocaleDateString("th-TH"),tier:"—"};setApplicants([next,...applicants]);setShowApply(false);setView("applications");};
 return <div className="shell">
  <aside className={mobile?"sidebar open":"sidebar"}><div className="brand"><div className="brand-mark">SL</div><div><b>STARLIVE</b><small>CREDIT MANAGEMENT</small></div><button className="mobile-close" onClick={()=>setMobile(false)}><X size={18}/></button></div>
   <div className="company"><Building2 size={16}/><span>บริษัท สตาร์ไลฟ์ ออนไลน์ จำกัด</span><ChevronDown size={14}/></div>
   {["WORKSPACE","CREDIT OPERATIONS","DOCUMENTS","ADMINISTRATION"].map(group=><div className="nav-group" key={group}><p>{group}</p>{nav.filter(n=>n.group===group).map(n=><button key={n.id} className={view===n.id?"nav-item active":"nav-item"} onClick={()=>{setView(n.id);setMobile(false)}}><n.icon size={17}/><span>{n.label}</span></button>)}</div>)}
   <div className="sidebar-bottom"><ShieldCheck size={17}/><span>Secure Credit Workspace</span><small>Version 0.1 · Development</small></div>
  </aside>
  {mobile&&<div className="scrim" onClick={()=>setMobile(false)}/>}
  <main className="main"><header className="topbar"><button className="menu-button" onClick={()=>setMobile(true)}><Menu/></button><div className="crumb">StarLive <span>/</span> {title}</div><div className="top-actions"><button className="portal-launch" onClick={()=>setPortal(true)}>Customer Portal ↗</button><span className="env"><i/> DEVELOPMENT</span><div className="avatar">SA</div><div className="user"><b>System Admin</b><small>ผู้ดูแลระบบ</small></div></div></header>
   <section className="content"><div className="page-head"><div><div className="eyebrow">TRADE CREDIT MANAGEMENT</div><h1>{title}</h1><p>ระบบบริหารเครดิตการค้าและคำขอวงเงินเครดิต</p></div><button className="primary" onClick={()=>setShowApply(true)}><Plus size={17}/> สร้างคำขอเครดิต</button></div>
   {view==="overview"&&<><div className="welcome"><div><span className="welcome-label">CREDIT OPERATIONS CENTER</span><h2>บริหารเครดิตอย่างเป็นระบบ<br/>ตั้งแต่สมัครจนถึงติดตามชำระ</h2><p>รวมคำขอเครดิต การประเมินความเสี่ยง และการอนุมัติไว้ในพื้นที่ทำงานเดียว</p></div><div className="welcome-icon"><Handshake size={76}/></div></div><div className="stats"><Stat icon={<ClipboardList/>} label="คำขอทั้งหมด" value={String(applicants.length)} note="ทะเบียนคำขอในระบบ" tone="blue"/><Stat icon={<Activity/>} label="รอตรวจสอบ / พิจารณา" value={String(applicants.filter(a=>a.status!=="อนุมัติ").length)} note="รายการที่ต้องดำเนินการ" tone="amber"/><Stat icon={<BadgeCheck/>} label="อนุมัติแล้ว" value="0" note="รอเชื่อม Workflow จริง" tone="green"/><Stat icon={<Banknote/>} label="วงเงินที่ขอรวม" value={money(applicants.reduce((s,a)=>s+a.amount,0))} note="ยอดคำขอตัวอย่าง" tone="purple"/></div><div className="grid-two"><div className="panel"><div className="panel-head"><div><h3>คำขอเครดิตล่าสุด</h3><p>ติดตามรายการที่เข้าสู่ระบบ</p></div><button className="text-button" onClick={()=>setView("applications")}>ดูทะเบียนทั้งหมด →</button></div><Applications rows={applicants.slice(0,4)}/></div><div className="panel"><div className="panel-head"><div><h3>กระบวนการเครดิต</h3><p>Workflow หลักของบริษัท</p></div></div><div className="steps">{["รับคำขอและตรวจเอกสาร","ตรวจสอบลูกค้า / หน้าร้าน","ประเมิน Credit Scoring","พิจารณาและอนุมัติวงเงิน","เปิดวงเงินและควบคุมหนี้"].map((s,i)=><div className="step" key={s}><span>{i+1}</span><div><b>{s}</b><small>{i===0?"Online / พนักงานขาย":i===1?"ฝ่ายขาย / แอดมิน":i===2?"บัญชี / สินเชื่อ":i===3?"ผู้มีอำนาจอนุมัติ":"บัญชี / ERP-OMS"}</small></div></div>)}</div></div></div></>}
   {view==="applications"&&<div className="panel"><div className="panel-head"><div><h3>ทะเบียนคำขอเครดิต</h3><p>คำขอจากช่องทางออนไลน์และพนักงานขายใช้ทะเบียนเดียวกัน</p></div><div className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ค้นหาเลขที่ / ชื่อลูกค้า / สถานะ"/></div></div><Applications rows={filtered}/></div>}
   {view!=="overview"&&view!=="applications"&&<div className="panel placeholder"><div className="placeholder-icon"><Store size={30}/></div><h3>{title}</h3><p>โมดูลนี้อยู่ในแผนพัฒนา จะเชื่อมกับฐานข้อมูลและ Workflow ตามนโยบายเครดิตของบริษัท</p><div className="todo">ขอบเขต: {view==="scoring"?"คะแนน 100 คะแนน และ Tier A–D":view==="approvals"?"อนุมัติร่วมตามวงเงินและลำดับอำนาจ":view==="documents"?"FM-CR-01 / FM-CR-02 / FM-CR-03 และเอกสารประกอบ":view==="collections"?"วางบิล รับชำระ และติดตามหนี้ค้าง":view==="policy"?"ตั้งค่าเกณฑ์ทดลองซื้อและวัน Auto-Hold": "วงเงินคงเหลือและการตรวจสอบก่อนเปิด SO"}</div></div>}
   <footer>© 2026 StarLive Online Co., Ltd. · StarLive Credit Management <span>INTERNAL BUSINESS SYSTEM</span></footer>
   </section>
  </main>
  {showApply&&<div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShowApply(false)}}><form className="modal" onSubmit={create}><div className="modal-head"><div><div className="eyebrow">NEW CREDIT APPLICATION</div><h2>สร้างคำขอเครดิต</h2></div><button type="button" className="icon-button" onClick={()=>setShowApply(false)}><X/></button></div><label>ชื่อบุคคล / ชื่อนิติบุคคล<input name="name" required placeholder="ระบุชื่อผู้สมัคร"/></label><div className="form-row"><label>ประเภทผู้สมัคร<select name="type"><option>นิติบุคคล</option><option>บุคคลธรรมดา</option></select></label><label>วงเงินที่ต้องการ (บาท)<input name="amount" type="number" min="1" required placeholder="เช่น 100000"/></label></div><div className="notice">รายการนี้เป็นข้อมูลตัวอย่างในหน้าจอพัฒนา ยังไม่ได้บันทึกลงฐานข้อมูลจริง</div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setShowApply(false)}>ยกเลิก</button><button className="primary"><Plus size={16}/> เพิ่มคำขอตัวอย่าง</button></div></form></div>}
 </div>
}
function Stat({icon,label,value,note,tone}:{icon:React.ReactNode;label:string;value:string;note:string;tone:string}){return <div className="stat"><div className={"stat-icon "+tone}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>}
function Applications({rows}:{rows:Applicant[]}){return <div className="table-wrap"><table><thead><tr><th>เลขทะเบียน</th><th>ผู้สมัคร</th><th>ช่องทาง</th><th>วงเงินที่ขอ</th><th>Tier</th><th>สถานะ</th><th>วันที่</th></tr></thead><tbody>{rows.map(a=><tr key={a.id}><td className="ref">{a.id}</td><td><b>{a.name}</b><small className="sub">{a.type}</small></td><td>{a.channel}</td><td className="amount">{money(a.amount)}</td><td>{a.tier}</td><td><span className="status">{a.status}</span></td><td>{a.date}</td></tr>)}{rows.length===0&&<tr><td colSpan={7} className="empty">ไม่พบรายการ</td></tr>}</tbody></table></div>}
