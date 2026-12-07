"use client";
import { useEffect, useRef, useState } from "react";
import { Bold, Italic, Underline, List, ListOrdered, AlignLeft, AlignCenter, AlignRight, Download, Printer, Undo, Redo, ImagePlus, Table2, FileDown, Highlighter, Link, Search, CalendarDays, Clock3 } from "lucide-react";
import type { OfficeFile } from "../app/page";
function sanitizeHTML(source:string):string{
 const parsed=new DOMParser().parseFromString(source,"text/html");
 parsed.querySelectorAll("script,iframe,object,embed,form,base,meta,link").forEach(node=>node.remove());
 parsed.querySelectorAll("*").forEach(element=>{
  Array.from(element.attributes).forEach(attribute=>{
   const name=attribute.name.toLowerCase(),value=attribute.value.trim().toLowerCase();
   if(name.startsWith("on")||((name==="href"||name==="src"||name==="xlink:href")&&(value.startsWith("javascript:")||value.startsWith("vbscript:"))))element.removeAttribute(attribute.name);
  });
 });
 return parsed.body.innerHTML;
}
export default function Writer({file,onChange,onExport}:{file:OfficeFile;onChange:(p:Partial<OfficeFile>)=>void;onExport:()=>void}){
 const ref=useRef<HTMLDivElement>(null);const [tab,setTab]=useState("Home");const [stats,setStats]=useState({words:0,characters:0});const [pageSize,setPageSize]=useState<"A4"|"Letter">("A4");const [pageMargin,setPageMargin]=useState<"Narrow"|"Normal"|"Wide">("Normal");const [pageOrientation,setPageOrientation]=useState<"Portrait"|"Landscape">("Portrait");
 useEffect(()=>{if(ref.current&&ref.current.innerHTML!==(file.content||""))ref.current.innerHTML=sanitizeHTML(file.content||"");const text=(file.content||"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").trim();setStats({words:text?text.split(/\s+/).filter(Boolean).length:0,characters:text.length});},[file.id,file.content]);
 const cmd=(c:string,v?:string)=>{ref.current?.focus();document.execCommand(c,false,v);if(ref.current)onChange({content:ref.current.innerHTML});};
 const insertTable=()=>{const rows=Number(prompt("Number of rows","3")||3),cols=Number(prompt("Number of columns","3")||3);if(rows<1||cols<1||rows>20||cols>12)return;let html="<table><tbody>";for(let r=0;r<rows;r++){html+="<tr>";for(let c=0;c<cols;c++)html+="<td>&nbsp;</td>";html+="</tr>";}html+="</tbody></table><p></p>";cmd("insertHTML",html);};
 const insertImage=()=>{const url=prompt("Paste an image URL");if(url)cmd("insertImage",url);};
 const insertLocalImage=()=>{const picker=document.createElement("input");picker.type="file";picker.accept="image/*";picker.onchange=()=>{const file=picker.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{if(typeof reader.result==="string")cmd("insertHTML",`<img src="${reader.result}" alt="${file.name.replace(/[&<>"]/g,"")} " style="max-width:100%;height:auto"/>`);};reader.readAsDataURL(file);};picker.click();};
 const insertLink=()=>{const url=prompt("Enter a web address");if(url)cmd("createLink",url);};
 const findReplace=()=>{const find=prompt("Find text");if(!find)return;const replacement=prompt("Replace with","");if(replacement===null)return;const root=ref.current;if(!root)return;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes:Text[]=[];while(walker.nextNode())nodes.push(walker.currentNode as Text);let count=0;nodes.forEach(node=>{if(node.textContent?.includes(find)){node.textContent=node.textContent.split(find).join(replacement);count++;}});onChange({content:root.innerHTML});alert("Updated "+count+" text block(s).");};
 const saveDocx=async()=>{
  const {Document,Packer,Paragraph,TextRun,HeadingLevel,AlignmentType,Table,TableRow,TableCell,WidthType,ImageRun}=await import("docx");
  const root=new DOMParser().parseFromString(ref.current?.innerHTML||"","text/html").body;
  const runs=(node:Node,style:{bold?:boolean;italic?:boolean;underline?:{type:"single"}}={}):any[]=>{
   if(node.nodeType===Node.TEXT_NODE)return node.textContent?[new TextRun({text:node.textContent,...style})]:[];
   if(!(node instanceof HTMLElement))return [];
   const next={bold:style.bold||node.tagName==="B"||node.tagName==="STRONG",italic:style.italic||node.tagName==="I"||node.tagName==="EM",underline:style.underline||(node.tagName==="U"?{type:"single"}:undefined)};
   if(node.tagName==="BR")return [new TextRun({text:"\n"})];
   if(node.tagName==="IMG"){const src=(node as HTMLImageElement).src;if(!src.startsWith("data:image/"))return [];const encoded=src.split(",")[1]||"";const data=Uint8Array.from(atob(encoded),character=>character.charCodeAt(0));const width=Math.min(520,Math.max(80,Number((node as HTMLImageElement).getAttribute("width"))||320));const height=Math.min(520,Math.max(60,Number((node as HTMLImageElement).getAttribute("height"))||200));return [new ImageRun({data,type:src.startsWith("data:image/jpeg")?"jpg":"png",transformation:{width,height}})];}
   return Array.from(node.childNodes).flatMap(child=>runs(child,next));
  };
  const children:(InstanceType<typeof Paragraph>|InstanceType<typeof Table>)[]=[];
  Array.from(root.children).forEach((el)=>{
   const htmlEl=el as HTMLElement;
   const tag=htmlEl.tagName.toLowerCase();
   const heading=tag==="h1"?HeadingLevel.HEADING_1:tag==="h2"?HeadingLevel.HEADING_2:tag==="h3"?HeadingLevel.HEADING_3:undefined;
   const alignment=htmlEl.style.textAlign==="center"?AlignmentType.CENTER:htmlEl.style.textAlign==="right"?AlignmentType.RIGHT:htmlEl.style.textAlign==="justify"?AlignmentType.JUSTIFIED:AlignmentType.LEFT;
   if(tag==="table"){
    const tableRows=Array.from(htmlEl.querySelectorAll("tr")).map(row=>new TableRow({children:Array.from(row.children).filter(cell=>cell.tagName==="TD"||cell.tagName==="TH").map(cell=>new TableCell({children:[new Paragraph({children:Array.from(cell.childNodes).flatMap(child=>runs(child)),spacing:{after:60}})],width:{size:100/Math.max(1,row.children.length),type:WidthType.PERCENTAGE},verticalAlign:"center"}))}));
    if(tableRows.length)children.push(new Table({rows:tableRows,width:{size:100,type:WidthType.PERCENTAGE},columnWidths:undefined}));
   }else{
    children.push(new Paragraph({children:runs(el),heading,alignment,bullet:tag==="li"?{level:0}:undefined,spacing:{after:160}}));
   }
  });
  if(!children.length)children.push(new Paragraph({text:""}));
  const pageDimensions=pageSize==="A4"?{width:11906,height:16838}:{width:12240,height:15840};if(pageOrientation==="Landscape"){const width=pageDimensions.width;pageDimensions.width=pageDimensions.height;pageDimensions.height=width;}const marginTwips=pageMargin==="Narrow"?720:pageMargin==="Wide"?1800:1440;
  const doc=new Document({sections:[{properties:{page:{...pageDimensions,margin:{top:marginTwips,right:marginTwips,bottom:marginTwips,left:marginTwips}}},children}]});
  const blob=await Packer.toBlob(doc);const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file.title+".docx";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const tabs=["Home","Insert","Layout","Review","View"];
 return <div className="editor-view"><div className="editor-header"><span className="app-file-icon writer"><b>W</b></span><input className="doc-title-input" value={file.title} onChange={e=>onChange({title:e.target.value})}/><span className="editor-save">Saved locally</span><button className="outline-button small" onClick={saveDocx}><FileDown size={15}/> DOCX</button><button className="outline-button small" onClick={onExport}><Download size={15}/> HTML</button></div>
 <div className="ribbon-tabs">{tabs.map(t=><button key={t} className={tab===t?"ribbon-tab active":"ribbon-tab"} onClick={()=>setTab(t)}>{t}</button>)}</div>
 <div className="ribbon">
 {tab==="Home"&&<><div className="ribbon-group"><button onClick={()=>cmd("undo")} title="Undo"><Undo/></button><button onClick={()=>cmd("redo")} title="Redo"><Redo/></button></div><div className="ribbon-divider"/><select aria-label="Font family" onChange={e=>cmd("fontName",e.target.value)}><option>Arial</option><option>Calibri</option><option>Georgia</option><option>Times New Roman</option><option>Verdana</option></select><select aria-label="Font size" onChange={e=>cmd("fontSize",e.target.value)}><option value="3">11</option><option value="2">10</option><option value="4">14</option><option value="5">18</option><option value="6">24</option><option value="7">36</option></select><div className="ribbon-divider"/><div className="ribbon-group"><button onClick={()=>cmd("bold")}><Bold/></button><button onClick={()=>cmd("italic")}><Italic/></button><button onClick={()=>cmd("underline")}><Underline/></button><button onClick={()=>cmd("insertUnorderedList")}><List/></button><button onClick={()=>cmd("insertOrderedList")}><ListOrdered/></button></div><div className="ribbon-divider"/><div className="ribbon-group"><button onClick={()=>cmd("justifyLeft")}><AlignLeft/></button><button onClick={()=>cmd("justifyCenter")}><AlignCenter/></button><button onClick={()=>cmd("justifyRight")}><AlignRight/></button></div><select aria-label="Paragraph style" onChange={e=>cmd("formatBlock",e.target.value)}><option value="p">Normal</option><option value="h1">Title</option><option value="h2">Heading 1</option><option value="h3">Heading 2</option><option value="blockquote">Quote</option></select></>}
 {tab==="Insert"&&<><button onClick={insertTable}><Table2/> Table</button><button onClick={insertImage}><ImagePlus/> Image URL</button><button onClick={insertLocalImage}><ImagePlus/> Image file</button><button onClick={()=>cmd("insertHorizontalRule")}>Horizontal line</button><button onClick={()=>cmd("insertText",new Date().toLocaleDateString())}><CalendarDays/> Date</button><button onClick={()=>cmd("insertText",new Date().toLocaleTimeString())}><Clock3/> Time</button><label className="ribbon-button">Text color <input aria-label="Text color" type="color" defaultValue="#26344a" onChange={e=>cmd("foreColor",e.target.value)}/></label><button onClick={insertLink}><Link/> Hyperlink</button><button onClick={()=>cmd("insertHTML","<div style='break-before:page;page-break-before:always'></div>")} >Page break</button><button onClick={()=>cmd("removeFormat")}>Clear formatting</button></>}
 {tab==="Layout"&&<><label className="ribbon-button">Page size <select aria-label="Page size" value={pageSize} onChange={e=>setPageSize(e.target.value as "A4"|"Letter")}><option value="A4">A4</option><option value="Letter">Letter</option></select></label><label className="ribbon-button">Orientation <select aria-label="Page orientation" value={pageOrientation} onChange={e=>setPageOrientation(e.target.value as "Portrait"|"Landscape")}><option value="Portrait">Portrait</option><option value="Landscape">Landscape</option></select></label><label className="ribbon-button">Margins <select aria-label="Page margins" value={pageMargin} onChange={e=>setPageMargin(e.target.value as "Narrow"|"Normal"|"Wide")}><option value="Narrow">Narrow</option><option value="Normal">Normal</option><option value="Wide">Wide</option></select></label><button onClick={()=>cmd("formatBlock","p")}>Normal paragraph</button><button onClick={()=>cmd("justifyFull")}>Justify text</button><button onClick={()=>cmd("indent")}>Increase indent</button><button onClick={()=>cmd("outdent")}>Decrease indent</button><button onClick={()=>window.print()}><Printer/> Print layout</button></>}
 {tab==="Review"&&<><button onClick={findReplace}><Search/> Find & replace</button><button onClick={()=>cmd("strikeThrough")}>Strikethrough</button><button onClick={()=>cmd("superscript")}>Superscript</button><button onClick={()=>cmd("subscript")}>Subscript</button><label className="ribbon-button"><Highlighter/> Highlight <input aria-label="Highlight color" type="color" defaultValue="#fff29a" onChange={e=>cmd("hiliteColor",e.target.value)}/></label></> }
 {tab==="View"&&<><button onClick={()=>window.print()}><Printer/> Print / PDF</button><span className="ribbon-hint">Page view · 100%</span></>}
 </div>
 <div className="paper-wrap"><article className="paper writer-paper" style={{width:pageOrientation==="Landscape"?(pageSize==="A4"?1123:1056):(pageSize==="A4"?794:816),minHeight:pageOrientation==="Landscape"?(pageSize==="A4"?794:816):(pageSize==="A4"?1123:1056),padding:pageMargin==="Narrow"?"48px":pageMargin==="Wide"?"120px":"96px"}} ref={ref} contentEditable suppressContentEditableWarning spellCheck onInput={e=>{const text=e.currentTarget.innerText;setStats({words:text.trim()?text.trim().split(/\s+/).filter(Boolean).length:0,characters:text.length});onChange({content:e.currentTarget.innerHTML});}}/><div className="writer-status">{stats.words} words · {stats.characters} characters · Autosaved locally</div></div></div>;
}
