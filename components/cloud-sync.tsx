"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import type { OfficeFile } from "../app/page";
import { Cloud, LogIn, LogOut, RefreshCw, X, AlertTriangle } from "lucide-react";

const supabase = createClient(
  "https://sovplenmmqoucovnhwmp.supabase.co",
  "sb_publishable_Nr0_PP1b5Gh-_sOSEZUXX42dl"
);

type CloudRow = { id: string; document: OfficeFile; updated_at: string; revision: number; pdf_path: string | null };
const pdfPath = (userId: string, fileId: string) => userId + "/" + fileId + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".pdf";
const withoutPdf = (file: OfficeFile): OfficeFile => {
  const document = { ...file };
  delete document.pdf;
  return document;
};

export default function CloudSync({ files, onFilesChange, deletedIds, onDeleted }: {
  files: OfficeFile[];
  deletedIds: string[];
  onDeleted: (id: string) => void;
  onFilesChange: (files: OfficeFile[] | ((previous: OfficeFile[]) => OfficeFile[])) => void;
}) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Sign in to sync your documents across devices.");
  const [connected, setConnected] = useState(false);
  const [conflicts, setConflicts] = useState(0);
  const ready = useRef(false);
  const filesRef = useRef(files);
  const onFilesChangeRef = useRef(onFilesChange);
  const onDeletedRef = useRef(onDeleted);
  const lastRemote = useRef<Record<string, number>>({});
  const revisions = useRef<Record<string, number>>({});
  const syncing = useRef(new Set<string>());
  useEffect(() => { filesRef.current = files; onFilesChangeRef.current = onFilesChange; onDeletedRef.current = onDeleted; }, [files, onFilesChange, onDeleted]);

  const applyRemote = useCallback(async (row: CloudRow, userId: string, detectConflict = true) => {
    let incoming = row.document;
    if (row.pdf_path) {
      const { data, error } = await supabase.storage.from("office-pdfs").download(row.pdf_path);
      if (error) throw error;
      incoming = { ...incoming, pdf: data };
    }
    const local = filesRef.current.find(file => file.id === row.id);
    const remoteTime = Number(incoming.updatedAt || Date.parse(row.updated_at) || 0);
    const previousRemote = lastRemote.current[row.id] || 0;
    if (detectConflict && local && local.updatedAt > previousRemote && local.updatedAt !== remoteTime) {
      const copy = { ...local, id: local.id + "-conflict-" + Date.now(), title: local.title + " (conflict copy)", updatedAt: Date.now() };
      onFilesChangeRef.current(previous => [...previous.filter(file => file.id !== copy.id), copy]);
      setConflicts(value => value + 1);
      setMessage("Both devices changed this file. Your version was saved as a conflict copy.");
    }
    lastRemote.current[row.id] = remoteTime;
    revisions.current[row.id] = Number(row.revision || 1);
    onFilesChangeRef.current(previous => {
      const current = previous.find(file => file.id === row.id);
      if (current && current.updatedAt > remoteTime && !detectConflict) return previous;
      return [...previous.filter(file => file.id !== row.id), incoming];
    });
  }, []);

  const upload = useCallback(async (items: OfficeFile[], userId: string) => {
    for (const file of items) {
      if (syncing.current.has(file.id)) continue;
      syncing.current.add(file.id);
      try {
        let path: string | null = null;
        let previousPdfPath: string | null = null;
        if (file.kind === "pdf" && file.pdf) {
          const { data: previous, error: previousError } = await supabase.from("office_documents").select("pdf_path").eq("user_id", userId).eq("id", file.id).maybeSingle();
          if (previousError) throw previousError;
          previousPdfPath = previous?.pdf_path || null;
          path = pdfPath(userId, file.id);
          const { error: storageError } = await supabase.storage.from("office-pdfs")
            .upload(path, file.pdf, { contentType: "application/pdf", upsert: false });
          if (storageError) throw storageError;
        } else if (file.kind === "pdf") {
          setMessage("This PDF has no local file data to upload.");
          continue;
        }

        const row = {
          user_id: userId,
          id: file.id,
          title: file.title,
          kind: file.kind,
          document: withoutPdf(file),
          updated_at: new Date(file.updatedAt).toISOString(),
          pdf_path: path,
        };
        const expected = revisions.current[file.id] || 0;
        if (expected === 0) {
          const { data, error } = await supabase.from("office_documents").insert({ ...row, revision: 1 }).select("revision").maybeSingle();
          if (error) {
            if (error.code !== "23505") throw error;
            if (path) await supabase.storage.from("office-pdfs").remove([path]);
            const { data: latest, error: readError } = await supabase.from("office_documents").select("revision").eq("user_id", userId).eq("id", file.id).maybeSingle();
            if (readError) throw readError;
            revisions.current[file.id] = Number(latest?.revision || 0);
            const copy = { ...file, id: file.id + "-conflict-" + Date.now(), title: file.title + " (conflict copy)", updatedAt: Date.now() };
            onFilesChangeRef.current(previous => [...previous.filter(item => item.id !== copy.id), copy]);
            setConflicts(value => value + 1);
            setMessage("A simultaneous edit was detected. Your copy was preserved separately.");
            continue;
          }
          revisions.current[file.id] = Number(data?.revision || 1);
        } else {
          const { data, error } = await supabase.from("office_documents").update({ ...row, revision: expected + 1 })
            .eq("user_id", userId).eq("id", file.id).eq("revision", expected).select("revision").maybeSingle();
          if (error) throw error;
          if (!data) {
            const { data: latest, error: readError } = await supabase.from("office_documents").select("id,document,updated_at,revision,pdf_path").eq("user_id", userId).eq("id", file.id).maybeSingle();
            if (readError) throw readError;
            if (path) await supabase.storage.from("office-pdfs").remove([path]);
            const copy = { ...file, id: file.id + "-conflict-" + Date.now(), title: file.title + " (conflict copy)", updatedAt: Date.now() };
            onFilesChangeRef.current(previous => [...previous.filter(item => item.id !== copy.id), copy]);
            setConflicts(value => value + 1);
            if (latest) await applyRemote(latest as CloudRow, userId, false);
            setMessage("Concurrent edits detected. Both versions have been preserved.");
            continue;
          }
          revisions.current[file.id] = Number(data.revision);
        }
        if (previousPdfPath && previousPdfPath !== path) await supabase.storage.from("office-pdfs").remove([previousPdfPath]);
        lastRemote.current[file.id] = file.updatedAt;
      } catch (error) {
        setMessage("Sync paused: " + (error instanceof Error ? error.message : "network error"));
      } finally {
        syncing.current.delete(file.id);
      }
    }
    if (navigator.onLine) setMessage("Cloud sync is up to date.");
  }, [applyRemote]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) { ready.current = false; setConnected(false); lastRemote.current = {}; revisions.current = {}; }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const userId = session?.user.id;
    if (!userId) return;
    let cancelled = false;
    ready.current = false;
    setConnected(false);
    setMessage("Loading your cloud documents…");
    (async () => {
      const { data, error } = await supabase.from("office_documents")
        .select("id,document,updated_at,revision,pdf_path").eq("user_id", userId);
      if (error) { if (!cancelled) setMessage("Cloud load failed: " + error.message); return; }
      const remote = (data || []) as CloudRow[];
      const remoteIds = new Set(remote.map(row => row.id));
      for (const row of remote) {
        if (cancelled) return;
        try { await applyRemote(row, userId, true); }
        catch (e) { setMessage("Could not download a cloud file: " + (e instanceof Error ? e.message : "unknown error")); }
      }
      if (cancelled) return;
      const unsynced = filesRef.current.filter(file => !remoteIds.has(file.id));
      ready.current = true;
      setConnected(true);
      setMessage("Cloud sync is active. PDFs are included.");
      if (unsynced.length) await upload(unsynced, userId);
    })();
    const channel = supabase.channel("office-documents-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "office_documents", filter: "user_id=eq." + userId }, async payload => {
        if (payload.eventType === "DELETE") {
          const old = payload.old as { id?: string };
          if (old.id) onFilesChangeRef.current(previous => previous.filter(file => file.id !== old.id));
          return;
        }
        const row = payload.new as CloudRow;
        if (!row?.document?.id || Number(row.revision) <= (revisions.current[row.id] || 0)) return;
        try { await applyRemote(row, userId, true); setMessage("A document was updated from another device."); }
        catch (e) { setMessage("Live update failed: " + (e instanceof Error ? e.message : "unknown error")); }
      }).subscribe();
    return () => { cancelled = true; ready.current = false; supabase.removeChannel(channel); };
  }, [session?.user.id, applyRemote, upload]);

  useEffect(() => {
    const userId = session?.user.id;
    if (!userId || !ready.current) return;
    const timer = window.setTimeout(() => {
      const changed = files.filter(file => file.updatedAt > (lastRemote.current[file.id] || 0));
      if (changed.length) void upload(changed, userId);
    }, 900);
    const onOnline = () => {
      const pending = filesRef.current.filter(file => file.updatedAt > (lastRemote.current[file.id] || 0));
      if (pending.length) void upload(pending, userId);
    };
    window.addEventListener("online", onOnline);
    return () => { window.clearTimeout(timer); window.removeEventListener("online", onOnline); };
  }, [files, session?.user.id, upload]);

  useEffect(() => {
    const userId = session?.user.id;
    if (!userId || !deletedIds.length) return;
    let cancelled = false;
    (async () => {
      for (const id of deletedIds) {
        const { data: existing } = await supabase.from("office_documents").select("pdf_path").eq("user_id", userId).eq("id", id).maybeSingle();
        if (existing?.pdf_path) await supabase.storage.from("office-pdfs").remove([existing.pdf_path]);
        const { error } = await supabase.from("office_documents").delete().eq("user_id", userId).eq("id", id);
        if (!cancelled && !error) onDeletedRef.current(id);
        else if (error) setMessage("Delete sync will retry: " + error.message);
      }
    })();
    return () => { cancelled = true; };
  }, [deletedIds, session?.user.id]);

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
        {conflicts > 0 && <div style={{fontSize:12,display:"flex",gap:7,alignItems:"center",marginBottom:10,color:"#a16207"}}><AlertTriangle size={14}/> {conflicts} conflict copy/copies preserved. Review files with “(conflict copy)” in the name.</div>}
        <button className="outline-button small" disabled={busy} onClick={async()=>{setBusy(true);await upload(filesRef.current,session.user.id);setBusy(false);}}><RefreshCw size={14}/> Sync now</button>
        <button className="outline-button small" style={{marginLeft:8}} onClick={()=>supabase.auth.signOut()}><LogOut size={14}/> Sign out</button>
        <p style={{fontSize:11,lineHeight:1.5,opacity:.7,marginTop:12}}>Documents, spreadsheets, presentations and PDFs sync privately across your signed-in devices. Concurrent edits are preserved as conflict copies.</p>
      </> : <>
        <p style={{fontSize:13,opacity:.75,marginTop:0}}>Sign in with the same account on each device. Your files sync automatically and update in real time.</p>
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
