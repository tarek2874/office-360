"use client";
import { useState } from "react";
import { Download, Sigma, Bold, Italic, AlignLeft, AlignCenter, AlignRight, Plus, Trash2 } from "lucide-react";
import type { OfficeFile } from "../app/page";

const col=(n:number)=>{let s="";while(n>=0){s=String.fromCharCode(n%26+65)+s;n=Math.floor(n/26)-1;}return s;};
const colIndex=(s:string)=>s.split("").reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
const cellPattern=/^([A-Z]+)([1-9]\d*)$/i;
type Value=number|string;
type Token={type:"number"|"ref"|"name"|"op"|"eof";value:string};

function tokenize(source:string):Token[]{
 const tokens:Token[]=[];const re=/\s*(?:(\d+(?:\.\d*)?|\.\d+)(?:([eE][+-]?\d+))?|([A-Za-z]+\d+)|([A-Za-z_][A-Za-z_0-9]*)|(>=|<=|<>|.))/gy;
 let pos=0;
 while(pos<source.length){re.lastIndex=pos;const m=re.exec(source);if(!m)throw Error("Invalid formula");pos=re.lastIndex;
  if(m[1])tokens.push({type:"number",value:m[1]+(m[2]||"")});
  else if(m[3])tokens.push({type:"ref",value:m[3].toUpperCase()});
  else if(m[4])tokens.push({type:"name",value:m[4].toUpperCase()});
  else if(m[5])tokens.push({type:"op",value:m[5]});
 }
 tokens.push({type:"eof",value:""});return tokens;
}
function evaluateFormula(source:string,cells:Record<string,string>,stack:string[]=[]):Value{
 const tokens=tokenize(source.replace(/^=/,""));let at=0;
 const peek=()=>tokens[at],take=()=>tokens[at++];
 const numeric=(v:Value)=>{if(typeof v==="number")return v;if(v==="")return 0;const n=Number(v);if(!Number.isFinite(n))throw Error("#VALUE!");return n;};
 const resolve=(key:string):Value=>{const k=key.toUpperCase();if(stack.includes(k))throw Error("#CYCLE!");const raw=cells[k]??"";if(!raw.startsWith("="))return raw===""?0:(Number.isFinite(Number(raw))?Number(raw):raw);return evaluateFormula(raw,cells,[...stack,k]);};
 const range=(a:string,b:string):Value[]=>{const ma=a.match(cellPattern),mb=b.match(cellPattern);if(!ma||!mb)throw Error("#REF!");const c1=colIndex(ma[1].toUpperCase()),c2=colIndex(mb[1].toUpperCase()),r1=Number(ma[2]),r2=Number(mb[2]);if(Math.abs(c2-c1)>200||Math.abs(r2-r1)>1000)throw Error("#RANGE!");const values:Value[]=[];for(let r=Math.min(r1,r2);r<=Math.max(r1,r2);r++)for(let c=Math.min(c1,c2);c<=Math.max(c1,c2);c++)values.push(resolve(col(c)+r));return values;};
 const primary=():Value=>{
  const t=take();
  if(t.type==="number")return Number(t.value);
  if(t.type==="ref"){if(peek().value===":"){take();const end=take();if(end.type!=="ref")throw Error("#REF!");return range(t.value,end.value) as unknown as Value;}return resolve(t.value);}
  if(t.value==="("){const v=expression();if(take().value!==")")throw Error("#PARSE!");return v;}
  if(t.type==="name"){if(take().value!=="(")throw Error("#NAME?");const args:(Value|Value[])[]=[];if(peek().value!==")"){while(true){const start=at;let depth=0,colon=-1;for(let i=at;i<tokens.length;i++){const v=tokens[i].value;if(v==="(")depth++;if(v===")"){if(depth===0)break;depth--;}if(v===":"&&depth===0){colon=i;break;}if(v===","&&depth===0)break;}
      if(colon>=0){const first=tokens.slice(start,colon);const second=tokens.slice(colon+1).find(x=>x.type==="ref");if(first.length!==1||first[0].type!=="ref"||!second)throw Error("#REF!");at=colon+1;take();args.push(range(first[0].value,take().value) as unknown as Value);}
      else args.push(expression());
      if(peek().value!==",")break;take();
    }}if(take().value!==")")throw Error("#PARSE!");const flat=args.flatMap(v=>Array.isArray(v)?v:[v]);const nums=flat.filter(v=>typeof v==="number"||v!=="").map(numeric);switch(t.value){case"SUM":return nums.reduce((a,b)=>a+b,0);case"PRODUCT":return nums.reduce((a,b)=>a*b,1);case"SQRT":return Math.sqrt(numeric(flat[0]??0));case"POWER":return Math.pow(numeric(flat[0]??0),numeric(flat[1]??0));case"MOD":return numeric(flat[1]??0)===0?"#DIV/0!":numeric(flat[0]??0)%numeric(flat[1]??0);case"AND":return flat.every(v=>numeric(v)!==0)?1:0;case"OR":return flat.some(v=>numeric(v)!==0)?1:0;case"NOT":return numeric(flat[0]??0)===0?1:0;case"AVERAGE":return nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:0;case"MIN":return nums.length?Math.min(...nums):0;case"MAX":return nums.length?Math.max(...nums):0;case"COUNT":return nums.length;case"COUNTA":return flat.filter(v=>v!==""&&v!==0).length;case"ABS":return Math.abs(numeric(flat[0]??0));case"ROUND":return Number(numeric(flat[0]??0).toFixed(Math.max(-10,Math.min(10,numeric(flat[1]??0)))));case"IF":return flat[0]? (numeric(flat[0])!==0?flat[1]??0:flat[2]??0):0;default:throw Error("#NAME?");}}
  throw Error("#PARSE!");
 };
 const unary=():Value=>{if(peek().value==="+"){take();return numeric(unary());}if(peek().value==="-"){take();return -numeric(unary());}return primary();};
 const power=():Value=>{let v=unary();if(peek().value==="^"){take();v=Math.pow(numeric(v),numeric(power()));}return v;};
 const term=():Value=>{let v=power();while(peek().value==="*"||peek().value==="/"){const op=take().value;const n=numeric(power());v=op==="*"?numeric(v)*n:(n===0?"#DIV/0!":numeric(v)/n);}return v;};
 const expression=():Value=>{let v=term();while(peek().value==="+"||peek().value==="-"||peek().value==="&"){const op=take().value,n=term();v=op==="+"?numeric(v)+numeric(n):op==="-"?numeric(v)-numeric(n):String(v)+String(n);}while([">","<",">=","<=","=","<>"].includes(peek().value)){const op=take().value,n=term();const a=typeof v==="number"?v:String(v),b=typeof n==="number"?n:String(n);v=(op===">"?a>b:op==="<"?a<b:op===">="?a>=b:op==="<="?a<=b:op==="="?a===b:a!==b)?1:0;}return v;};
 try{const result=expression();if(peek().type!=="eof")return "#PARSE!";return typeof result==="number"&&Number.isFinite(result)?result:String(result);}catch(e){return e instanceof Error?e.message:"#ERROR!";}
}
function display(value:Value):string{return typeof value==="number"?String(Number(value.toFixed(10))):value;}
function calc(expr:string,cells:Record<string,string>,key:string):string{
 if(!expr.startsWith("="))return expr;
 const result=evaluateFormula(expr,cells,[key]);return display(result);
}
export default function Spreadsheet({file,onChange,onExport}:{file:OfficeFile;onChange:(p:Partial<OfficeFile>)=>void;onExport:()=>void}){
 const [selected,setSelected]=useState("A1");const [activeSheet,setActiveSheet]=useState(0);const sheets=file.sheets?.length?file.sheets:[{name:"Sheet1",cells:file.cells||{},cellStyles:file.cellStyles||{}}];const current=sheets[Math.min(activeSheet,sheets.length-1)];const cells=current.cells||{};const cellStyles=current.cellStyles||{};const activeStyle=cellStyles[selected]||{};
 const updateSheet=(patch:Partial<{name:string;cells:Record<string,string>;cellStyles:Record<string,{bold?:boolean;italic?:boolean;align?:"left"|"center"|"right";color?:string;background?:string}>}>)=>{const next=sheets.map((item,index)=>index===activeSheet?{...item,...patch}:item);onChange({sheets:next,cells:next[activeSheet].cells,cellStyles:next[activeSheet].cellStyles});};
 const style=(patch:Partial<{bold:boolean;italic:boolean;align:"left"|"center"|"right";color:string;background:string}>)=>updateSheet({cellStyles:{...cellStyles,[selected]:{...activeStyle,...patch}}});
 const set=(key:string,value:string)=>{updateSheet({cells:{...cells,[key]:value}});};
 const addSheet=()=>{const next=[...sheets,{name:`Sheet${sheets.length+1}`,cells:{}}];onChange({sheets:next,cells:{}});setActiveSheet(next.length-1);setSelected("A1");};
 const renameSheet=(index:number)=>{const name=prompt("Worksheet name",sheets[index].name)?.trim();if(!name)return;if(name.length>31||/[\\\\/?*\\[\\]:]/.test(name)){alert("Worksheet names must be 31 characters or fewer and cannot contain \\ / ? * [ ] :");return;}if(sheets.some((item,i)=>i!==index&&item.name.toLowerCase()===name.toLowerCase())){alert("A worksheet with that name already exists.");return;}onChange({sheets:sheets.map((item,i)=>i===index?{...item,name}:item)});};
 const deleteSheet=()=>{if(sheets.length===1){alert("A workbook must contain at least one worksheet.");return;}if(!confirm(`Delete ${current.name}?`))return;const next=sheets.filter((_,i)=>i!==activeSheet);const target=Math.max(0,activeSheet-1);onChange({sheets:next,cells:next[target].cells,cellStyles:next[target].cellStyles});setActiveSheet(target);setSelected("A1");};
 const shown=(key:string)=>calc(cells[key]||"",cells,key);
 const selectedValue=cells[selected]||"";
 const rows=40,cols=18;
 return <div className="sheet-view"><div className="editor-header"><span className="app-file-icon sheet"><b>▦</b></span><input className="doc-title-input" value={file.title} onChange={e=>onChange({title:e.target.value})}/><span className="editor-save">Saved locally</span><button className="outline-button small" onClick={onExport}><Download size={15}/> XLSX</button></div>
 <div className="sheet-ribbon"><button className="sheet-tab active">Home</button><button className="sheet-tab">Insert</button><button className="sheet-tab">Formulas</button><button className="sheet-tab">Data</button><span className="ribbon-divider"/><button title="Bold" className={activeStyle.bold?"format-active":""} onClick={()=>style({bold:!activeStyle.bold})}><Bold/></button><button title="Italic" className={activeStyle.italic?"format-active":""} onClick={()=>style({italic:!activeStyle.italic})}><Italic/></button><button title="Align left" className={activeStyle.align==="left"?"format-active":""} onClick={()=>style({align:"left"})}><AlignLeft/></button><button title="Center" className={activeStyle.align==="center"?"format-active":""} onClick={()=>style({align:"center"})}><AlignCenter/></button><button title="Align right" className={activeStyle.align==="right"?"format-active":""} onClick={()=>style({align:"right"})}><AlignRight/></button><label className="sheet-color">Text <input aria-label="Cell text color" type="color" value={activeStyle.color||"#29364b"} onChange={e=>style({color:e.target.value})}/></label><label className="sheet-color">Fill <input aria-label="Cell fill color" type="color" value={activeStyle.background||"#ffffff"} onChange={e=>style({background:e.target.value})}/></label></div>
 <div className="formula-bar"><span className="cell-address">{selected}</span><span className="fx"><Sigma size={16}/></span><input value={selectedValue} onChange={e=>set(selected,e.target.value)} placeholder="Enter a value or formula, e.g. =SUM(B2:B8)"/></div>
 <div className="grid-scroll"><table className="spreadsheet-grid"><thead><tr><th className="corner"></th>{Array.from({length:cols},(_,c)=><th key={c}>{col(c)}</th>)}</tr></thead><tbody>{Array.from({length:rows},(_,r)=><tr key={r}><th>{r+1}</th>{Array.from({length:cols},(_,c)=>{const key=col(c)+(r+1);return <td key={key} className={selected===key?"selected-cell":""} onClick={()=>setSelected(key)}><input aria-label={key} style={{fontWeight:cellStyles[key]?.bold?"700":"400",fontStyle:cellStyles[key]?.italic?"italic":"normal",textAlign:cellStyles[key]?.align||"left",color:cellStyles[key]?.color||"inherit",backgroundColor:cellStyles[key]?.background||"transparent"}} value={cells[key]?.startsWith("=")?shown(key):(cells[key]||"")} onFocus={()=>setSelected(key)} onChange={e=>set(key,e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){const n=Number(key.match(/\d+/)![0]);setSelected(col(c)+Math.min(rows,n+1));(e.target as HTMLInputElement).blur();}}}/><span className="cell-result">{shown(key)!==cells[key]?shown(key):""}</span></td>;})}</tr>)}</tbody></table></div>
 <div className="sheet-tabs">{sheets.map((item,index)=><button key={`${item.name}-${index}`} className={index===activeSheet?"sheet-tab active":"sheet-tab"} onClick={()=>{setActiveSheet(index);setSelected("A1");}} onDoubleClick={()=>renameSheet(index)} title="Double-click to rename">{item.name}</button>)}<button className="sheet-add" onClick={addSheet} title="Add worksheet"><Plus size={14}/></button><button className="sheet-delete" onClick={deleteSheet} title="Delete active worksheet" disabled={sheets.length===1}><Trash2 size={13}/></button></div><div className="sheet-status"><span>{current.name}</span><span>{selected} · {selectedValue.startsWith("=")?shown(selected):"Ready"}</span><span>Formulas: SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, IF, ABS, ROUND · + − × ÷ ^ · cell references</span></div></div>;
}
