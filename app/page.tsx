"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, Sheet, Presentation, File as FileIcon, Plus, Search, Settings, Cloud, CloudOff, Download, Upload, Trash2, Pencil, MoreHorizontal, Sparkles, Menu, X, ChevronDown, Clock3, Star, LayoutGrid, PanelLeftClose, Check, ArrowLeft, Bold, Italic, List, AlignLeft, Printer, Command, FilePlus2 } from "lucide-react";

type Doc = { id: string; title: string; content: string; updatedAt: number; kind: "document" | "spreadsheet" | "presentation"; starred?: boolean };
const STORAGE_KEY = "office360.documents.v1";
const starter: Doc[] = [
  { id: "welcome", title: "Welcome to Office 360", kind: "document", updatedAt: Date.now(), starred: true, content: "<h1>Welcome to Office 360</h1><p>Your workspace is ready. Create a document, keep your work on this device, and continue building from here.</p><h2>Getting started</h2><ul><li>Write and format notes in the editor.</li><li>Import or export text and HTML files.</li><li>Your changes are saved automatically in this browser.</li></ul><p><strong>Next:</strong> spreadsheet, presentation, PDF tools, and cloud sync are planned for upcoming milestones.</p>" },
  { id: "meeting", title: "Meeting notes", kind: "document", updatedAt: Date.now() - 86400000, content: "<h1>Meeting notes</h1><p>Date: </p><h2>Agenda</h2><ul><li></li></ul><h2>Actions</h2><p></p>" }
];

function makeId() { return Math.random().toString(36).slice(2, 10); }
function dateLabel(ts: number) { return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(ts); }

export default function Home() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [view, setView] = useState<"home" | "editor" | "coming">("home");
  const [query, setQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState("Saved on this device");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState("Home");
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const activeDoc = docs.find(d => d.id === activeId) || null;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      setDocs(raw ? JSON.parse(raw) : starter);
    } catch { setDocs(starter); }
    setLoaded(true);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (!loaded) return;
    setSaveState("Saving…");
    const timer = window.setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
      setSaveState("Saved on this device");
    }, 350);
    return () => window.clearTimeout(timer);
  }, [docs, loaded]);

  useEffect(() => {
    if (view === "editor" && activeDoc && editorRef.current && editorRef.current.innerHTML !== activeDoc.content) {
      editorRef.current.innerHTML = activeDoc.content;
    }
  }, [view, activeId]);

  const filtered = useMemo(() => docs.filter(d => d.title.toLowerCase().includes(query.toLowerCase())), [docs, query]);
  const createDoc = (kind: Doc["kind"] = "document") => {
    const title = kind === "document" ? "Untitled document" : kind === "spreadsheet" ? "Untitled spreadsheet" : "Untitled presentation";
    const doc: Doc = { id: makeId(), title, kind, content: kind === "document" ? "<h1>Untitled document</h1><p>Start writing here…</p>" : "", updatedAt: Date.now() };
    setDocs(prev => [doc, ...prev]); setActiveId(doc.id); setView(kind === "document" ? "editor" : "coming"); setActiveTool(kind);
  };
  const updateActive = (patch: Partial<Doc>) => {
    if (!activeId) return;
    setDocs(prev => prev.map(d => d.id === activeId ? { ...d, ...patch, updatedAt: Date.now() } : d));
  };
  const openDoc = (doc: Doc) => { setActiveId(doc.id); setActiveTool(doc.kind); setView(doc.kind === "document" ? "editor" : "coming"); };
  const exportDoc = () => {
    if (!activeDoc) return;
    const blob = new Blob([activeDoc.content], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = activeDoc.title.replace(/[^a-z0-9-_ ]/gi, "").trim() + ".html"; a.click(); URL.revokeObjectURL(url);
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    const doc: Doc = { id: makeId(), title: file.name.replace(/\.[^.]+$/, ""), kind: "document", content: file.name.endsWith(".html") ? text : "<h1>" + file.name.replace(/\.[^.]+$/, "") + "</h1><p>" + text.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!)).replace(/\n/g, "<br>") + "</p>", updatedAt: Date.now() };
    setDocs(prev => [doc, ...prev]); setActiveId(doc.id); setView("editor"); setActiveTool("document");
  };
  const deleteDoc = (id: string) => { setDocs(prev => prev.filter(d => d.id !== id)); if (activeId === id) { setActiveId(null); setView("home"); } setMenuId(null); };
  const renameDoc = (doc: Doc) => { const name = window.prompt("Rename file", doc.title); if (name?.trim()) setDocs(prev => prev.map(d => d.id === doc.id ? { ...d, title: name.trim(), updatedAt: Date.now() } : d)); setMenuId(null); };
  const format = (command: string, value?: string) => { editorRef.current?.focus(); document.execCommand(command, false, value); if (editorRef.current) updateActive({ content: editorRef.current.innerHTML }); };
  const nav = (name: string) => { setActiveTool(name); if (name === "Home" || name === "Recent" || name === "Starred") setView("home"); else setView("coming"); };

  if (!loaded) return <div className="loading">Office 360</div>;

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><span>O</span><i>360</i></div><span className="brand-name">Office <b>360</b></span></div>
      <div className="top-center"><span className="online-dot"/><span>Personal workspace</span></div>
      <div className="top-actions"><button className="icon-btn mobile-menu" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu"><Menu size={18}/></button><span className="save-indicator"><Cloud size={15}/>{saveState}</span><button className="avatar">T</button></div>
    </header>
    <div className="layout">
      <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>
        <button className="new-button" onClick={() => createDoc()}><Plus size={18}/> New document <ChevronDown size={15}/></button>
        <button className="nav-item" onClick={() => nav("Home")}><LayoutGrid size={17}/> Home</button>
        <button className="nav-item" onClick={() => nav("Recent")}><Clock3 size={17}/> Recent</button>
        <button className="nav-item" onClick={() => nav("Starred")}><Star size={17}/> Starred</button>
        <div className="side-label">CREATE</div>
        <button className="nav-item" onClick={() => createDoc("document")}><FileText size={17} className="blue"/> Writer</button>
        <button className="nav-item" onClick={() => createDoc("spreadsheet")}><Sheet size={17} className="green"/> Spreadsheet</button>
        <button className="nav-item" onClick={() => createDoc("presentation")}><Presentation size={17} className="orange"/> Presentation</button>
        <button className="nav-item" onClick={() => nav("PDF tools")}><File size={17} className="red"/> PDF tools</button>
        <div className="side-bottom"><div className="storage-card"><div className="storage-icon"><CloudOff size={16}/></div><div><b>Local storage</b><small>Saved on this device</small></div></div><button className="nav-item muted" onClick={() => nav("Settings")}><Settings size={17}/> Settings</button><div className="side-foot">OFFICE 360 <span>v0.1 · Preview</span></div></div>
      </aside>
      <section className="main-area">
        {view === "home" && <div className="home-page">
          <div className="welcome-row"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>Good work starts here.</h1><p>Create, edit, and organize your files in one place.</p></div><button className="outline-button" onClick={() => fileRef.current?.click()}><Upload size={16}/> Import file</button><input ref={fileRef} type="file" accept=".txt,.html,.md,.csv" hidden onChange={e => importFile(e.target.files?.[0])}/></div>
          <div className="quick-grid">
            <button className="quick-card writer-card" onClick={() => createDoc("document")}><div className="quick-icon"><FileText size={22}/></div><div><b>Blank document</b><span>Start with a fresh page</span></div><Plus size={18} className="quick-plus"/></button>
            <button className="quick-card sheet-card" onClick={() => createDoc("spreadsheet")}><div className="quick-icon"><Sheet size={22}/></div><div><b>Spreadsheet</b><span>Organize your data</span></div><Plus size={18} className="quick-plus"/></button>
            <button className="quick-card slide-card" onClick={() => createDoc("presentation")}><div className="quick-icon"><Presentation size={22}/></div><div><b>Presentation</b><span>Bring ideas to life</span></div><Plus size={18} className="quick-plus"/></button>
          </div>
          <div className="section-head"><div><h2>Recent files</h2><p>Your work, right where you left it.</p></div><div className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search files"/></div></div>
          <div className="file-table">
            <div className="file-head"><span>Name</span><span>Type</span><span>Last opened</span><span></span></div>
            {filtered.length === 0 ? <div className="empty-state"><FilePlus2 size={28}/><b>No files found</b><span>Try another search or create a new file.</span></div> : filtered.map(doc => <div className="file-row" key={doc.id} onDoubleClick={() => openDoc(doc)}>
              <button className="file-name" onClick={() => openDoc(doc)}><span className={`file-icon ${doc.kind}`}>{doc.kind === "document" ? <FileText size={18}/> : doc.kind === "spreadsheet" ? <Sheet size={18}/> : <Presentation size={18}/>}</span><span>{doc.title}{doc.starred && <Star size={12} className="star-mini" fill="currentColor"/>}</span></button>
              <span className="file-type">{doc.kind === "document" ? "Document" : doc.kind === "spreadsheet" ? "Spreadsheet" : "Presentation"}</span><span className="file-date">{dateLabel(doc.updatedAt)}</span>
              <div className="file-menu-wrap"><button className="icon-btn" onClick={() => setMenuId(menuId === doc.id ? null : doc.id)}><MoreHorizontal size={18}/></button>{menuId === doc.id && <div className="dropdown"><button onClick={() => renameDoc(doc)}><Pencil size={14}/> Rename</button><button className="danger" onClick={() => deleteDoc(doc.id)}><Trash2 size={14}/> Delete</button></div>}</div>
            </div>)}
          </div>
          <div className="privacy-note"><Check size={14}/> Files are stored locally in this browser. Cloud sync is not connected yet.</div>
        </div>}
        {view === "editor" && activeDoc && <div className="editor-view">
          <div className="editor-header"><button className="back-btn" onClick={() => setView("home")}><ArrowLeft size={17}/></button><input className="doc-title-input" value={activeDoc.title} onChange={e => updateActive({title:e.target.value})}/><span className="editor-save">{saveState}</span><button className="outline-button small" onClick={exportDoc}><Download size={15}/> Export HTML</button></div>
          <div className="ribbon"><div className="ribbon-group"><button onClick={() => format("bold")} title="Bold"><Bold size={17}/></button><button onClick={() => format("italic")} title="Italic"><Italic size={17}/></button><button onClick={() => format("insertUnorderedList")} title="Bulleted list"><List size={17}/></button><button onClick={() => format("justifyLeft")} title="Align left"><AlignLeft size={17}/></button></div><div className="ribbon-divider"/><select aria-label="Text style" onChange={e => format("formatBlock", e.target.value)} defaultValue="p"><option value="p">Normal text</option><option value="h1">Title</option><option value="h2">Heading 1</option><option value="h3">Heading 2</option></select><div className="ribbon-divider"/><button onClick={() => window.print()}><Printer size={16}/> Print</button></div>
          <div className="paper-wrap"><div className="paper" ref={editorRef} contentEditable suppressContentEditableWarning onInput={e => updateActive({content:e.currentTarget.innerHTML})} spellCheck/></div>
        </div>}
        {view === "coming" && <div className="coming-page"><button className="back-btn" onClick={() => setView("home")}><ArrowLeft size={17}/> Back to home</button><div className="coming-icon">{activeTool === "spreadsheet" ? <Sheet/> : activeTool === "presentation" ? <Presentation/> : <FileIcon/>}</div><div className="eyebrow">OFFICE 360 · IN DEVELOPMENT</div><h1>{activeTool === "spreadsheet" ? "Spreadsheet" : activeTool === "presentation" ? "Presentation" : activeTool === "PDF tools" ? "PDF tools" : activeTool}</h1><p>This workspace is part of the Office 360 roadmap. The first milestone is the document editor and local file manager.</p><button className="primary-button" onClick={() => createDoc("document")}><Plus size={16}/> Create a document instead</button></div>}
      </section>
    </div>
  </main>;
}
