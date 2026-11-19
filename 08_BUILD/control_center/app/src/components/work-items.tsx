"use client";

import { useEffect, useState } from "react";

type Item = {
  id: string; item_type: string; title: string; description: string;
  status: string; priority: string; created_at: string;
};

const types = ["DEVELOPMENT","SOURCE_REVIEW","EVIDENCE_REVIEW","IDENTITY_REVIEW","RELATIONSHIP_REVIEW","CONFLICT","FALSE_POSITIVE_AUDIT","FALSE_NEGATIVE_AUDIT","RELATIONSHIP_COMPLETENESS_AUDIT","VALIDATION","CRITIC_FINDING","GUARDIAN_FINDING","DEPLOYMENT","SECURITY"];
const statuses = ["OPEN","TRIAGED","IN_PROGRESS","BLOCKED","READY_FOR_REVIEW","VERIFIED","CLOSED","REOPENED","WONT_FIX_WITH_REASON"];

export default function WorkItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("OPEN");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("DEVELOPMENT");
  const [priority, setPriority] = useState("MEDIUM");
  const [rationale, setRationale] = useState("");

  async function load() {
    const response = await fetch("/api/work-items", { cache: "no-store" });
    if (!response.ok) { setError("Werkitems konden niet worden geladen."); return; }
    const data = await response.json();
    setItems(data.items ?? []);
  }
  useEffect(() => { void load(); }, []);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const response = await fetch("/api/work-items", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, item_type: type, priority, rationale })
    });
    setBusy(false);
    if (!response.ok) { setError("Aanmaken mislukt. Controleer configuratie en verplichte velden."); return; }
    setTitle(""); setDescription(""); setRationale(""); await load();
  }

  async function transition(id: string, status: string) {
    const rationale = window.prompt("Waarom wijzig je de status?"); if (!rationale?.trim()) return;
    const evidence = ["VERIFIED","CLOSED"].includes(status) ? window.prompt("Bewijsreferentie(s), kommagescheiden:") : null;
    if (["VERIFIED","CLOSED"].includes(status) && !evidence?.trim()) { setError("Afsluiten vereist completion evidence."); return; }
    const closure = status === "WONT_FIX_WITH_REASON" ? window.prompt("Reden waarom dit niet wordt opgelost:") : null;
    if (status === "WONT_FIX_WITH_REASON" && !closure?.trim()) return;
    const response = await fetch("/api/work-items/" + encodeURIComponent(id), {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, rationale, completion_evidence: evidence ? evidence.split(",").map(x => x.trim()).filter(Boolean) : undefined, closure_reason: closure ?? undefined })
    });
    if (!response.ok) { setError("Statuswijziging geweigerd of niet opgeslagen."); return; }
    await load();
  }

  const visible = items.filter(item => filter === "ALL" || item.status === filter);
  return <section style={{ marginTop: 32 }}>
    <h2>Ontwikkel- en onderzoeksbacklog</h2>
    <form onSubmit={create} style={{ display: "grid", gap: 10, background: "#1c2633", padding: 18, borderRadius: 12 }}>
      <h3>Nieuw werkitem</h3>
      <input required placeholder="Titel" value={title} onChange={e => setTitle(e.target.value)} />
      <textarea required placeholder="Omschrijving en gewenste uitkomst" value={description} onChange={e => setDescription(e.target.value)} rows={3} />
      <select value={type} onChange={e => setType(e.target.value)}>{types.map(x => <option key={x}>{x}</option>)}</select>
      <select value={priority} onChange={e => setPriority(e.target.value)}>{["CRITICAL","HIGH","MEDIUM","LOW"].map(x => <option key={x}>{x}</option>)}</select>
      <input required placeholder="Reden voor registratie (audit)" value={rationale} onChange={e => setRationale(e.target.value)} />
      <button disabled={busy}>{busy ? "Opslaan…" : "Werkitem registreren"}</button>
    </form>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "18px 0" }}>
      {["OPEN","TRIAGED","IN_PROGRESS","BLOCKED","READY_FOR_REVIEW","REOPENED","VERIFIED","CLOSED","WONT_FIX_WITH_REASON","ALL"].map(x => <button key={x} onClick={() => setFilter(x)} aria-pressed={filter === x}>{x} ({x === "ALL" ? items.length : items.filter(i => i.status === x).length})</button>)}
    </div>
    {error && <p role="alert" style={{ color: "#ffb3a7" }}>{error}</p>}
    <div style={{ display: "grid", gap: 12 }}>
      {visible.map(item => <article key={item.id} style={{ background: "#1c2633", padding: 16, borderRadius: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><strong>{item.title}</strong><span>{item.priority} · {item.status}</span></div>
        <p>{item.description}</p><small>{item.id} · {item.item_type} · {new Date(item.created_at).toLocaleString("nl-NL")}</small>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          <select aria-label="Nieuwe status" defaultValue={item.status} id={"status-" + item.id}>{statuses.map(x => <option key={x}>{x}</option>)}</select>
          <button onClick={() => { const el = document.getElementById("status-" + item.id) as HTMLSelectElement; void transition(item.id, el.value); }}>Status wijzigen</button>
        </div>
      </article>)}
      {visible.length === 0 && <p>Geen werkitems in deze status. Er worden geen voorbeelditems als echte projectdata getoond.</p>}
    </div>
  </section>;
}
