"use client";
import { useState } from "react";
import { Plus, Trash2, ChevronUp, ChevronDown, Download, Presentation } from "lucide-react";
import type { OfficeFile } from "../app/page";
export default function Slides({file,onChange,onExport}:{file:OfficeFile;onChange:(p:Partial<OfficeFile>)=>void;onExport:()=>void}){
 const slides=file.slides||[{title:"Your presentation",body:"Add your ideas here"}];const [active,setActive]=useState(0);const current=slides[Math.min(active,slides.length-1)];
 const patch=(i:number,p:Partial<{title:string;body:string}>)=>onChange({slides:slides.map((s,n)=>n===i?{...s,...p}:s)});
 const add=()=>{const next=[...slides,{title:"New slide",body:"Add text here"}];onChange({slides:next});setActive(next.length-1);};
 const remove=()=>{if(slides.length===1)return;onChange({slides:slides.filter((_,i)=>i!==active)});setActive(Math.max(0,active-1));};
 const move=(dir:number)=>{const n=active+dir;if(n<0||n>=slides.length)return;const next=[...slides];[next[active],next[n]]=[next[n],next[active]];onChange({slides:next});setActive(n);};
 return <div className="slides-view"><div className="editor-header"><span className="app-file-icon slides"><Presentation/></span><input className="doc-title-input" value={file.title} onChange={e=>onChange({title:e.target.value})}/><span className="editor-save">Saved locally</span><button className="outline-button small" onClick={onExport}><Download size={15}/> PPTX</button></div>
 <div className="slides-ribbon"><span className="ribbon-hint">SLIDE EDITOR</span><label className="ribbon-hint">DESIGN <select aria-label="Presentation theme" value={file.theme||"classic"} onChange={e=>onChange({theme:e.target.value})}><option value="classic">Classic</option><option value="midnight">Midnight</option><option value="ocean">Ocean</option><option value="sunrise">Sunrise</option></select></label><button onClick={add}><Plus/> New slide</button><button onClick={remove}><Trash2/> Delete</button><button onClick={()=>move(-1)}><ChevronUp/> Move up</button><button onClick={()=>move(1)}><ChevronDown/> Move down</button></div>
 <div className="slides-workspace"><aside className="slide-list">{slides.map((s,i)=><button key={i} className={i===active?"slide-thumb active":"slide-thumb"} onClick={()=>setActive(i)}><small>{i+1}</small><b>{s.title||"Untitled slide"}</b><span>{s.body}</span></button>)}<button className="add-slide" onClick={add}><Plus/> Add slide</button></aside>
 <div className="slide-canvas-wrap"><div className={`slide-canvas theme-${file.theme||"classic"}`}><input className="slide-title" value={current?.title||""} onChange={e=>patch(active,{title:e.target.value})} placeholder="Click to add title"/><textarea className="slide-body" value={current?.body||""} onChange={e=>patch(active,{body:e.target.value})} placeholder="Click to add text"/></div><div className="slide-counter">Slide {active+1} of {slides.length}</div></div></div></div>;
}
