"use client";

import { useEffect, useRef, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import type { OfficeFile } from "../app/page";
import { Cloud, LogIn, LogOut, RefreshCw, X } from "lucide-react";

const supabase = createClient(
  "https://sovplenmmqoucovnhwmp.supabase.co",
  "sb_publishable_Nr0_PP1b5Gh-_sOSEZUXX42dl"
);

type CloudRow = { id: string; document: OfficeFile; updated_at: string };

export default function CloudSync({ files, onFilesChange }: {
  files: OfficeFile[];
  onFilesChange: (files: OfficeFile[] | ((previous: OfficeFile[]) => OfficeFile[])) => void;
}) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Sign in to sync your documents across devices.");
  const [connected, setConnected] = useState(false);
  const ready = useRef(false);
  const filesRef = useRef(files);
  const lastRemote = useRef<Record<string, number>>({});
  filesRef.current = files;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) { ready.current = false; setConnected(false); }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    ready.current = false;
    setConnected(false);
    setMessage("Loading your cloud documents…");
    (async () => {
      const { data, error } = await supabase.from("office_documents")
        .select("id,document,updated_at").eq("user_id", session.user.id);
      if (error) { if (!cancelled) setMessage("Cloud load failed: " + error.message); return; }
      const remote = (data || []) as CloudRow[];
      const local = filesRef.current.filter(file => file.kind !== "pdf");
      const merged = new Map<string, OfficeFile>();
      for (const file of local) merged.set(file.id, file);
      for (const row of remote) {
        const cloudFile = row.document;
        const localFile = merged.get(row.id);
        const cloudTime = Number(cloudFile.updatedAt || Date.parse(row.updated_at) || 0);
        lastRemote.current[row.id] = cloudTime;
        if (!localFile || cloudTime > localFile.updatedAt) merged.set(row.id, cloudFile);
      }
      if (cancelled) return;
      onFilesChange(previous => {
        const next = new Map(previous.map(file => [file.id, file]));
        for (const [id, file] of merged) next.set(id, file);
        return [...next.values()];
      });
      ready.current = true;
      setConnected(true);
      setMessage("Cloud sync is active on this device.");
      const toUpload = [...merged.values()].filter(file => file.kind !== "pdf" && file.updatedAt > (lastRemote.current[file.id] || 0));
      if (toUpload.length) await upload(toUpload, session.user.id);
    })();
    const channel = supabase.channel("office-documents-" + session.user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "office_documents", filter: "user_id=eq." + session.user.id }, payload => {
        if (payload.eventType === "DELETE") {
          const old = payload.old as { id?: string };
          if (old.id) onFilesChange(previous => previous.filter(file => file.id !== old.id));
          return;
        }
        const row = payload.new as CloudRow;
        if (!row?.document?.id) return;
        const incoming = row.document;
        const stamp = Number(incoming.updatedAt || Date.parse(row.updated_at) || 0);
        if (stamp <= (lastRemote.current[row.id] || 0)) return;
        lastRemote.current[row.id] = stamp;
        onFilesChange(previous => {
          const current = previous.find(file => file.id === incoming.id);
          if (current && current.updatedAt >= incoming.updatedAt) return previous;
          return [...previous.filter(file => file.id !== incoming.id), incoming];
        });
        setMessage("Updated from another device.");
      }).subscribe();
    return () => { cancelled = true; ready.current = false; supabase.removeChannel(channel); };
  }, [session?.user.id]);

  async function upload(items: OfficeFile[], userId: string) {
    const rows = items.filter(file => file.kind !== "pdf").map(file => ({
      user_id: userId, id: file.id, title: file.title, kind: file.kind,
      document: file, updated_at: new Date(file.updatedAt).toISOString()
    }));
    if (!rows.length) return;
    const { error } = await supabase.from("office_documents").upsert(rows, { onConflict: "user_id,id" });
    if (error) setMessage("Sync paused: " + error.message);
    else { for (const file of items) lastRemote.current[file.id] = file.updatedAt; setMessage("All supported files are synced."); }
  }

  useEffect(() => {
    if (!session?.user || !ready.current) return;
    const timer = window.setTimeout(() => {
      const changed = files.filter(file => file.kind !== "pdf" && file.updatedAt > (lastRemote.current[file.id] || 0));
      if (changed.length) {
        void upload(changed, session.user.id);
      }
    }, 900);
    const onOnline = () => { const pending = filesRef.current.filter(file => file.kind !== "pdf" && file.updatedAt > (lastRemote.current[file.id] || 0)); if (pending.length) void upload(pending, session.user.id); };
    window.addEventListener("online", onOnline);
    return () => { window.clearTimeout(timer); window.removeEventListener("online", onOnline); };
  }, [files, session?.user.id]);

  async function authenticate(mode: "login" | "signup") {
    setBusy(true); setMessage("Connecting…");
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === "signup" && !result.data.session) setMessage("Check your email to confirm your account, then sign in.");
    else setMessage("Signed in. Preparing cloud sync…");
  }

  return <>
    <button className="icon-btn" title="Cloud sync" onClick={() => setOpen(value => !value)} style={{display:"inline-flex",alignItems:"center",gap:6,width:"auto",padding:"0 10px"}}>
      {connected ? <Cloud size={16} color="#16a34a"/> : <Cloud size={16}/>} <span style={{fontSize:12}}>Cloud</span>
    </button>
    {open && <div style={{position:"fixed",zIndex:1000,top:68,right:20,width:"min(370px,calc(100vw - 32px))",background:"var(--panel,#fff)",color:"var(--text,#172033)",border:"1px solid var(--border,#dce2ea)",borderRadius:14,boxShadow:"0 16px 48px #14233b24",padding:18}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
        <div style={{display:"flex",alignItems:"center",gap:8,fontWeight:700}}><Cloud size={18}/> Office 360 Cloud</div>
        <button className="icon-btn" onClick={() => setOpen(false)}><X size={16}/></button>
      </div>
      {session ? <>
        <div style={{fontSize:13,marginBottom:8}}>Signed in as <b>{session.user.email}</b></div>
        <div style={{fontSize:13,padding:"10px 12px",borderRadius:9,background:"#16a34a12",marginBottom:12}}>{message}</div>
        <button className="outline-button small" disabled={busy} onClick={async()=>{setBusy(true);await upload(filesRef.current.filter(f=>f.kind!=="pdf"),session.user.id);setBusy(false);}}><RefreshCw size={14}/> Sync now</button>
        <button className="outline-button small" style={{marginLeft:8}} onClick={()=>supabase.auth.signOut()}><LogOut size={14}/> Sign out</button>
        <p style={{fontSize:11,lineHeight:1.5,opacity:.7,marginTop:12}}>Writer, spreadsheets and presentations sync automatically. PDF files remain on this device for now.</p>
      </> : <>
        <p style={{fontSize:13,opacity:.75,marginTop:0}}>Sign in with the same account on each device. Your supported files will sync automatically and update in real time.</p>
        <input aria-label="Email" type="email" autoComplete="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)} style={{width:"100%",boxSizing:"border-box",padding:11,border:"1px solid var(--border,#dce2ea)",borderRadius:8,marginBottom:8,background:"transparent",color:"inherit"}}/>
        <input aria-label="Password" type="password" autoComplete="current-password" placeholder="Password (at least 6 characters)" value={password} onChange={e=>setPassword(e.target.value)} style={{width:"100%",boxSizing:"border-box",padding:11,border:"1px solid var(--border,#dce2ea)",borderRadius:8,marginBottom:10,background:"transparent",color:"inherit"}}/>
        <div style={{display:"flex",gap:8}}>
          <button className="primary-button" disabled={busy || !email || password.length<6} onClick={()=>authenticate("login")}><LogIn size={14}/> Sign in</button>
          <button className="outline-button small" disabled={busy || !email || password.length<6} onClick={()=>authenticate("signup")}>Create account</button>
        </div>
        <p role="status" style={{fontSize:12,marginBottom:0,marginTop:10,opacity:.8}}>{message}</p>
      </>}
    </div>}
  </>;
}
