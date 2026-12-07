"use client";
import { useMemo, useState } from "react";
import { Download, Plus, Minus, Sigma, Bold, Italic, AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import type { OfficeFile } from "../app/page";
const col=(n:number)=>{let s="";while(n>=0){s=String.fromCharCode(n%26+65)+s;n=Math.floor(n/26)-1;}return s;};
function calc(expr:string,cells:Record<string,string>):string{
 if(!expr.startsWith("="))return expr;
 const sum=expr.match(/^=(SUM|AVERAGE|MIN|MAX|COUNT)\(([A-Z]+\d+):([A-Z]+\d+)\)$/i);
 if(sum){const [,fn,a,b]=sum;const c1=a.match(/[A-Z]+/)![0],c2=b.match(/[A-Z]+/)![0],r1=Number(a.match(/\d+/)![0]),r2=Number(b.match(/\d+/)![0]);const start=colIndex(c1),end=colIndex(c2),vals:number[]=[];for(let r=r1;r<=r2;r++)for(let c=start;c<=end;c++){const v=Number(cells[col(c)+(r)]);if(Number.isFinite(v)&&cells[col(c)+(r)]!=="")vals.push(v);}if(fn.toUpperCase()==="COUNT")return String(vals.length);if(!vals.length)return "0";if(fn.toUpperCase()==="SUM")return String(vals.reduce((x,y)=>x+y,0));if(fn.toUpperCase()==="AVERAGE")return String(vals.reduce((x,y)=>x+y,0)/vals.length);return String(fn.toUpperCase()==="MIN"?Math.min(...vals):Math.max(...vals));}
 const ref=expr.match(/^=([A-Z]+\d+)$/);if(ref)return cells[ref[1]]||"0";
 return expr;
}
function colIndex(s:string){return s.split("").reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;}
export default function Spreadsheet({file,onChange,onExport}:{file:OfficeFile;onChange:(p:Partial<OfficeFile>)=>void;onExport:()=>void}){
 const [selected,setSelected]=useState("A1"),[formula,setFormula]=useState("");const cells=file.cells||{};
 const set=(key:string,value:string)=>{onChange({cells:{...cells,[key]:value}});};
 const shown=(key:string)=>calc(cells[key]||"",cells);
 const selectedValue=cells[selected]||"";
 const rows=30,cols=16;
 return <div className="sheet-view"><div className="editor-header"><span className="app-file-icon sheet"><b>▦</b></span><input className="doc-title-input" value={file.title} onChange={e=>onChange({title:e.target.value})}/><span className="editor-save">Saved locally</span><button className="outline-button small" onClick={onExport}><Download size={15}/> XLSX</button></div>
 <div className="sheet-ribbon"><button className="sheet-tab active">Home</button><button className="sheet-tab">Insert</button><button className="sheet-tab">Formulas</button><button className="sheet-tab">Data</button><span className="ribbon-divider"/><button title="Bold"><Bold/></button><button title="Italic"><Italic/></button><button title="Align left"><AlignLeft/></button><button title="Center"><AlignCenter/></button><button title="Align right"><AlignRight/></button></div>
 <div className="formula-bar"><span className="cell-address">{selected}</span><span className="fx"><Sigma size={16}/></span><input value={selectedValue} onChange={e=>set(selected,e.target.value)} placeholder="Enter a value or formula, e.g. =SUM(B2:B8)"/></div>
 <div className="grid-scroll"><table className="spreadsheet-grid"><thead><tr><th className="corner"></th>{Array.from({length:cols},(_,c)=><th key={c}>{col(c)}</th>)}</tr></thead><tbody>{Array.from({length:rows},(_,r)=><tr key={r}><th>{r+1}</th>{Array.from({length:cols},(_,c)=>{const key=col(c)+(r+1);return <td key={key} className={selected===key?"selected-cell":""} onClick={()=>{setSelected(key);setFormula(cells[key]||"");}}><input aria-label={key} value={cells[key]||""} onFocus={()=>{setSelected(key);setFormula(cells[key]||"");}} onChange={e=>set(key,e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){const n=Number(key.match(/\d+/)![0]);setSelected(col(c)+Math.min(rows,n+1));(e.target as HTMLInputElement).blur();}}}/><span className="cell-result">{shown(key)!==cells[key]?shown(key):""}</span></td>;})}</tr>)}</tbody></table></div>
 <div className="sheet-status"><span>Sheet1</span><span>{selected} · {selectedValue.startsWith("=")?shown(selected):"Ready"}</span><span>Basic formulas: SUM, AVERAGE, MIN, MAX, COUNT</span></div></div>;
}
