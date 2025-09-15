"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
type Note = { id: number; title: string; body: string | null; created_at: string };

export default function Page() {
  const [email, setEmail] = useState(""), [pass, setPass] = useState("");
  const [status, setStatus] = useState("Loading…");
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState(""), [body, setBody] = useState("");

  async function refreshNotes() {
    const { data, error } = await supabase.from("notes").select("*").order("created_at", { ascending: false });
    if (error) return setStatus(error.message);
    setNotes(data || []); setStatus(`Loaded ${data?.length ?? 0} note(s).`);
  }

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (s?.user) { setStatus(`Signed in as ${s.user.email}`); refreshNotes(); }
      else { setStatus("Signed out"); setNotes([]); }
    });
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) { setStatus(`Session active for ${session.user.email}`); refreshNotes(); }
      else setStatus("Signed out");
    })();
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signInOrUp() {
    setStatus("Signing in…");
    const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
    if (error) {
      if (/Invalid/i.test(error.message)) {
        setStatus("Creating account…");
        const { error: upErr } = await supabase.auth.signUp({ email, password: pass });
        if (upErr) setStatus(`Sign-up error: ${upErr.message}`);
        else setStatus("Sign-up initiated. Confirm email if required, then Sign In.");
      } else setStatus(`Sign-in error: ${error.message}`);
    } else setStatus("Signed in ✓");
  }

  async function addNote() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return setStatus("Sign in first");
    if (!title.trim()) return setStatus("Title is required");
    const { error } = await supabase.from("notes").insert({ user_id: user.id, title, body });
    if (error) return setStatus(error.message);
    setTitle(""); setBody(""); refreshNotes();
  }

  return (
    <main style={{ padding: 24, fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial" }}>
      <h1>Supabase Auth + Notes</h1>
      <div style={{ marginTop: 8 }}>{status}</div>
      <div style={{ marginTop: 12 }}>
        <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="password" type="password" value={pass} onChange={e=>setPass(e.target.value)} />
        <button onClick={signInOrUp}>Sign In / Sign Up</button>
        <button onClick={() => supabase.auth.signOut()} style={{ marginLeft: 8 }}>Sign out</button>
      </div>
      <div style={{ marginTop: 12 }}>
        <input placeholder="title" value={title} onChange={e=>setTitle(e.target.value)} />
        <input placeholder="body" value={body} onChange={e=>setBody(e.target.value)} />
        <button onClick={addNote}>Add Note</button>
      </div>
      <ul style={{ marginTop: 12 }}>
        {notes.map(n => (<li key={n.id}>{n.title} — {n.body ?? ""}</li>))}
      </ul>
    </main>
  );
}
