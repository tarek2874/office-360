"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText, Sheet, Presentation, File as FileIcon, Plus, Search, Settings, Cloud, Download, Upload, Trash2, Pencil, MoreHorizontal, Menu, ChevronDown, Clock3, Star, LayoutGrid, Check, FilePlus2, PanelLeftClose, X, HardDrive, ShieldCheck } from "lucide-react";
import Writer from "../components/writer";
import Spreadsheet from "../components/spreadsheet";
import Slides from "../components/slides";
import PdfTools from "../components/pdf-tools";

export type OfficeFile = {
  id: string; title: string; kind: "writer" | "spreadsheet" | "presentation" | "pdf";
  updatedAt: number; starred?: boolean; content?: string; cells?: Record<string,string>; cellStyles?: Record<string,{bold?:boolean;italic?:boolean;align?:"left"|"center"|"right";color?:string;background?:string}>;
  slides?: {title:string;body:string}[]; theme?: string; pdf?: Blob;
};
const DB_NAME = "office360-local";
const STORE = "files";
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve,reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE,{keyPath:"id"}); };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}
async function readFiles(): Promise<OfficeFile[]> {
  const db=await openDB();
  return new Promise((resolve,reject)=>{const req=db.transaction(STORE,"readonly").objectStore(STORE).getAll();req.onsuccess=()=>resolve(req.result as OfficeFile[]);req.onerror=()=>reject(req.error);});
}
async function writeFiles(files: OfficeFile[]) {
  const db=await openDB();
  return new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");const store=tx.objectStore(STORE);store.clear();files.forEach(f=>store.put(f));tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
}
const now=()=>Date.now();
const id=()=>Math.random().toString(36).slice(2,11);
const kindName=(kind:OfficeFile["kind"])=>({writer:"Writer document",spreadsheet:"Spreadsheet",presentation:"Presentation",pdf:"PDF file"}[kind]);
const sample: OfficeFile[]=[
 {id:"welcome",title:"Welcome to Office 360",kind:"writer",updatedAt:now(),starred:true,content:"<h1>Welcome to Office 360</h1><p>Your free office workspace is ready.</p><h2>What you can do</h2><ul><li>Create and edit documents</li><li>Build spreadsheets with formulas</li><li>Create presentation slides</li><li>Open, annotate and combine PDF files</li></ul><p>Your work is saved locally on this device.</p>"},
 {id:"budget",title:"Monthly budget",kind:"spreadsheet",updatedAt:now()-3600000,cells:{"A1":"Category","B1":"Planned","C1":"Actual","A2":"Rent","B2":"1200","C2":"1200","A3":"Food","B3":"400","C3":"365","A4":"Transport","B4":"120","C4":"98","A5":"Total","B5":"=SUM(B2:B4)","C5":"=SUM(C2:C4)"}}
];

export default function Home(){
 const [files,setFiles]=useState<OfficeFile[]>([]),[ready,setReady]=useState(false),[activeId,setActiveId]=useState<string|null>(null),[tabs,setTabs]=useState<string[]>([]),[query,setQuery]=useState(""),[section,setSection]=useState("Home"),[sidebar,setSidebar]=useState(true),[menu,setMenu]=useState<string|null>(null),[save,setSave]=useState("Saved on this device"),[showNew,setShowNew]=useState(false);
 const active=files.find(f=>f.id===activeId)||null;
 useEffect(()=>{readFiles().then(found=>{setFiles(found.length?found:sample);if(!found.length)writeFiles(sample);}).catch(()=>setFiles(sample)).finally(()=>setReady(true));if("serviceWorker" in navigator)navigator.serviceWorker.register((process.env.NEXT_PUBLIC_BASE_PATH||"")+"/sw.js").catch(()=>{});},[]);
 useEffect(()=>{if(!ready)return;setSave("Saving…");const t=setTimeout(()=>writeFiles(files).then(()=>setSave("Saved on this device")).catch(()=>setSave("Save failed")),300);return()=>clearTimeout(t);},[files,ready]);
 const visible=useMemo(()=>files.filter(f=>(section!=="Starred"||f.starred)&&(section!=="Recent"||now()-f.updatedAt<30*24*60*60*1000)&&f.title.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,section==="Recent"?20:files.length),[files,query,section]);
 const create=(kind:OfficeFile["kind"])=>{const titles={writer:"Untitled document",spreadsheet:"Untitled spreadsheet",presentation:"Untitled presentation",pdf:"Untitled PDF"};const f:OfficeFile={id:id(),title:titles[kind],kind,updatedAt:now(),content:kind==="writer"?"<h1>Untitled document</h1><p>Start writing…</p>":undefined,cells:kind==="spreadsheet"?{}:undefined,slides:kind==="presentation"?[{title:"Your presentation",body:"Add your ideas here"}]:undefined};setFiles(p=>[f,...p]);open(f.id);setShowNew(false);};
 const open=(fileId:string)=>{setActiveId(fileId);setTabs(p=>p.includes(fileId)?p:[...p,fileId]);setSection("Home");};
 const update=(patch:Partial<OfficeFile>)=>{if(!activeId)return;setFiles(p=>p.map(f=>f.id===activeId?{...f,...patch,updatedAt:now()}:f));};
 const closeTab=(fileId:string)=>{setTabs(p=>p.filter(x=>x!==fileId));if(activeId===fileId){const next=tabs.find(x=>x!==fileId);setActiveId(next||null);}};
 const remove=(fileId:string)=>{setFiles(p=>p.filter(f=>f.id!==fileId));closeTab(fileId);setMenu(null);};
 const rename=(f:OfficeFile)=>{const name=prompt("Rename file",f.title);if(name?.trim())setFiles(p=>p.map(x=>x.id===f.id?{...x,title:name.trim(),updatedAt:now()}:x));setMenu(null);};
 const importFiles=async(list:FileList|null)=>{if(!list)return;for(const file of Array.from(list)){const ext=file.name.split(".").pop()?.toLowerCase();let f:OfficeFile;if(ext==="pdf"){f={id:id(),title:file.name.replace(/\.pdf$/i,""),kind:"pdf",updatedAt:now(),pdf:file};}else if(["xlsx","xls","csv"].includes(ext||"")){const XLSX=await import("xlsx");const wb=XLSX.read(await file.arrayBuffer());const ws=wb.Sheets[wb.SheetNames[0]];const rows=XLSX.utils.sheet_to_json<string[]>(ws,{header:1,defval:""});const cells:Record<string,string>={};rows.forEach((row:any[],ri)=>row.forEach((v,ci)=>cells[String.fromCharCode(65+ci)+(ri+1)]=String(v)));f={id:id(),title:file.name.replace(/\.[^.]+$/,""),kind:"spreadsheet",updatedAt:now(),cells};}else if(["pptx"].includes(ext||"")){f={id:id(),title:file.name.replace(/\.[^.]+$/,""),kind:"presentation",updatedAt:now(),slides:[{title:"Imported presentation",body:"PPTX preview/import will be expanded in a later compatibility milestone."}]};}else{let content="";if(ext==="docx"){const mammoth=await import("mammoth");const result=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});content=result.value;}else{const text=await file.text();content=ext==="html"||ext==="htm"?text:"<h1>"+file.name.replace(/\.[^.]+$/,"")+"</h1><p>"+text.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]!)).replace(/\n/g,"<br>")+"</p>";}f={id:id(),title:file.name.replace(/\.[^.]+$/,""),kind:"writer",updatedAt:now(),content};}setFiles(p=>[f,...p]);open(f.id);}};
 const exportFile=async(f:OfficeFile)=>{if(f.kind==="writer"){const blob=new Blob([f.content||""],{type:"text/html;charset=utf-8"});download(blob,f.title+".html");}else if(f.kind==="spreadsheet"){const XLSX=await import("xlsx");const wb=XLSX.utils.book_new();const data=Array.from({length:40},(_,r)=>Array.from({length:16},(_,c)=>f.cells?.[String.fromCharCode(65+c)+(r+1)]||""));XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(data),"Sheet1");XLSX.writeFile(wb,f.title+".xlsx");}else if(f.kind==="presentation"){const PptxGenJS=(await import("pptxgenjs")).default;const pptx=new PptxGenJS();pptx.layout="LAYOUT_WIDE";(f.slides||[]).forEach((s,i)=>{const slide=pptx.addSlide();const theme=f.theme||"classic";const palettes:Record<string,{bg:string;title:string;body:string;accent:string}>={classic:{bg:"FFFFFF",title:"24324A",body:"536176",accent:"4169E1"},midnight:{bg:"17233B",title:"FFFFFF",body:"D7E0F0",accent:"75A7FF"},ocean:{bg:"EAF4FA",title:"123B55",body:"426579",accent:"1A91A8"},sunrise:{bg:"FFF4E8",title:"56331F",body:"795A43",accent:"E18A42"}};const p=palettes[theme]||palettes.classic;slide.background={color:p.bg};slide.addShape(pptx.ShapeType.rect,{x:0,y:0,w:.16,h:7.5,fill:{color:p.accent},line:{color:p.accent}});slide.addText(s.title,{x:.8,y:.85,w:11.2,h:1,fontFace:"Aptos Display",fontSize:30,bold:true,color:p.title,margin:0});slide.addText(s.body,{x:.85,y:2.1,w:10.7,h:4.2,fontFace:"Aptos",fontSize:21,color:p.body,breakLine:false,margin:0.05,bullet:{indent:18}});slide.addText(String(i+1).padStart(2,"0"),{x:11.5,y:6.9,w:.8,h:.25,fontSize:9,color:p.accent,align:"right"});});await pptx.writeFile({fileName:f.title+".pptx"});}else if(f.pdf)download(f.pdf,f.title+".pdf");};
 function download(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const backup=async()=>{const payload=await Promise.all(files.map(async f=>({...f,pdf:undefined,pdfBytes:f.pdf?Array.from(new Uint8Array(await f.pdf.arrayBuffer())):undefined})));download(new Blob([JSON.stringify({format:"office360-backup",version:1,createdAt:new Date().toISOString(),files:payload})],{type:"application/json"}),"office-360-backup.json");};
 const restore=async(file?:File)=>{if(!file)return;try{const data=JSON.parse(await file.text());if(data.format!=="office360-backup"||data.version!==1||!Array.isArray(data.files))throw new Error("Invalid backup");const restored:OfficeFile[]=data.files.map((f:any)=>({...f,pdf:Array.isArray(f.pdfBytes)?new Blob([new Uint8Array(f.pdfBytes).buffer],{type:"application/pdf"}):undefined}));setFiles(restored);setActiveId(null);setTabs([]);setSection("Home");alert("Backup restored successfully.");}catch{alert("This backup file is invalid or damaged.");}};
 if(!ready)return <div className="loading">Office 360</div>;
 return <main className="app-shell">
  <header className="topbar"><div className="brand"><div className="brand-mark">O<i>360</i></div><span className="brand-name">Office <b>360</b></span></div><div className="top-center"><span className="online-dot"/><span>Personal workspace</span></div><div className="top-actions"><button className="icon-btn mobile-menu" onClick={()=>setSidebar(!sidebar)}><Menu size={18}/></button><span className="save-indicator"><Cloud size={15}/>{save}</span><button className="avatar">T</button></div></header>
  <div className="layout">
   <aside className={`sidebar ${sidebar?"":"collapsed"}`}>
    <button className="new-button" onClick={()=>setShowNew(!showNew)}><Plus size={17}/> New file <ChevronDown size={15}/></button>
    {showNew&&<div className="new-menu">{(["writer","spreadsheet","presentation"] as const).map(k=><button key={k} onClick={()=>create(k)}>{k==="writer"?<FileText/>:k==="spreadsheet"?<Sheet/>:<Presentation/>}{kindName(k)}</button>)}</div>}
    <button className={`nav-item ${section==="Home"?"selected":""}`} onClick={()=>{setSection("Home");setActiveId(null)}}><LayoutGrid size={17}/> Home</button>
    <button className="nav-item" onClick={()=>{setSection("Recent");setActiveId(null)}}><Clock3 size={17}/> Recent</button><button className="nav-item" onClick={()=>{setSection("Starred");setActiveId(null)}}><Star size={17}/> Starred</button>
    <div className="side-label">OFFICE APPS</div>
    <button className="nav-item" onClick={()=>create("writer")}><FileText size={17} className="blue"/> Writer</button><button className="nav-item" onClick={()=>create("spreadsheet")}><Sheet size={17} className="green"/> Spreadsheets</button><button className="nav-item" onClick={()=>create("presentation")}><Presentation size={17} className="orange"/> Presentations</button><button className="nav-item" onClick={()=>create("pdf")}><FileIcon size={17} className="red"/> PDF tools</button>
    <div className="side-bottom"><div className="storage-card"><div className="storage-icon"><HardDrive size={16}/></div><div><b>On-device storage</b><small>Private · Works offline</small></div></div><button className="nav-item muted" onClick={()=>setSection("Settings")}><Settings size={17}/> Settings</button><div className="side-foot">OFFICE 360 <span>v0.2 · Preview</span></div></div>
   </aside>
   <section className="main-area">
    {active&&<div className="tabbar"><div className="tabs">{tabs.map(t=>{const f=files.find(x=>x.id===t);return f?<button key={t} className={t===activeId?"tab active":"tab"} onClick={()=>setActiveId(t)}>{f.kind==="writer"?<FileText/>:f.kind==="spreadsheet"?<Sheet/>:f.kind==="presentation"?<Presentation/>:<FileIcon/>}<span>{f.title}</span><i onClick={e=>{e.stopPropagation();closeTab(t)}}><X size={13}/></i></button>:null})}</div><button className="tab-home" onClick={()=>{setActiveId(null);setSection("Home")}}><PanelLeftClose size={16}/></button></div>}
    {active?.kind==="writer"&&<Writer file={active} onChange={update} onExport={()=>exportFile(active)}/>}
    {active?.kind==="spreadsheet"&&<Spreadsheet file={active} onChange={update} onExport={()=>exportFile(active)}/>}
    {active?.kind==="presentation"&&<Slides file={active} onChange={update} onExport={()=>exportFile(active)}/>}
    {active?.kind==="pdf"&&<PdfTools file={active} onChange={update} onDownload={()=>exportFile(active)}/>}
    {!active&&section==="Settings"&&<div className="settings-page"><div className="eyebrow">PREFERENCES</div><h1>Settings</h1><div className="setting-card"><HardDrive/><div><b>Backup and restore</b><p>Export all your documents, spreadsheets, slides and PDFs into one backup file. Restore it on another device or keep it as a safety copy.</p><div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}><button className="outline-button small" onClick={backup}><Download size={14}/> Download backup</button><label className="outline-button small"><Upload size={14}/> Restore backup<input type="file" accept="application/json,.json" hidden onChange={e=>restore(e.target.files?.[0])}/></label></div></div></div><div className="setting-card"><ShieldCheck/><div><b>Local-first privacy</b><p>Documents are stored in this browser's private IndexedDB database. No account or cloud upload is required.</p></div></div><div className="setting-card"><Cloud/><div><b>Cloud sync</b><p>Cloud sync is not connected yet. The app currently works offline on this device.</p></div></div></div>}
    {!active&&section!=="Settings"&&<div className="home-page">
     <div className="welcome-row"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>Everything you need to create.</h1><p>Documents, spreadsheets, presentations and PDFs in one place.</p></div><label className="outline-button import-button"><Upload size={16}/> Import files<input type="file" multiple accept=".txt,.md,.html,.htm,.docx,.xlsx,.xls,.csv,.pptx,.pdf" onChange={e=>importFiles(e.target.files)}/></label></div>
     <div className="quick-grid">
      <button className="quick-card writer-card" onClick={()=>create("writer")}><div className="quick-icon"><FileText size={22}/></div><div><b>Writer</b><span>Documents and notes</span></div><Plus className="quick-plus"/></button>
      <button className="quick-card sheet-card" onClick={()=>create("spreadsheet")}><div className="quick-icon"><Sheet size={22}/></div><div><b>Spreadsheets</b><span>Tables and formulas</span></div><Plus className="quick-plus"/></button>
      <button className="quick-card slide-card" onClick={()=>create("presentation")}><div className="quick-icon"><Presentation size={22}/></div><div><b>Presentations</b><span>Slides and layouts</span></div><Plus className="quick-plus"/></button>
      <button className="quick-card pdf-card" onClick={()=>create("pdf")}><div className="quick-icon"><FileIcon size={22}/></div><div><b>PDF tools</b><span>View, annotate and merge</span></div><Plus className="quick-plus"/></button>
     </div>
     <div className="section-head"><div><h2>{section==="Starred"?"Starred files":section==="Recent"?"Recent files":"Your files"}</h2><p>Saved on this device and available offline.</p></div><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search files"/></div></div>
     <div className="file-table"><div className="file-head"><span>Name</span><span>File type</span><span>Last modified</span><span/></div>
      {!visible.length?<div className="empty-state"><FilePlus2 size={28}/><b>No files found</b><span>Create a file or import an existing one.</span></div>:visible.sort((a,b)=>b.updatedAt-a.updatedAt).map(f=><div className="file-row" key={f.id}><button className="file-name" onClick={()=>open(f.id)}><span className={`file-icon ${f.kind}`}>{f.kind==="writer"?<FileText/>:f.kind==="spreadsheet"?<Sheet/>:f.kind==="presentation"?<Presentation/>:<FileIcon/>}</span><span>{f.title}{f.starred&&<Star size={12} className="star-mini" fill="currentColor"/>}</span></button><span className="file-type">{kindName(f.kind)}</span><span className="file-date">{new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(f.updatedAt)}</span><div className="file-menu-wrap"><button className="icon-btn" onClick={()=>setMenu(menu===f.id?null:f.id)}><MoreHorizontal size={18}/></button>{menu===f.id&&<div className="dropdown"><button onClick={()=>{setFiles(p=>p.map(x=>x.id===f.id?{...x,starred:!x.starred}:x));setMenu(null)}}><Star size={14}/>{f.starred?"Unstar":"Star"}</button><button onClick={()=>rename(f)}><Pencil size={14}/> Rename</button><button onClick={()=>exportFile(f)}><Download size={14}/> Download</button><button className="danger" onClick={()=>remove(f.id)}><Trash2 size={14}/> Delete</button></div>}</div></div>)}
     </div><div className="privacy-note"><Check size={14}/> Local-first storage is enabled. Files remain on this device unless you export or share them.</div>
    </div>}
   </section>
  </div>
 </main>;
}
