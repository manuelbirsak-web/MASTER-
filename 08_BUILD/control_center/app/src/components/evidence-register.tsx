"use client";

import { useEffect, useState } from "react";

type RecordItem = { id: string; object_type: string; status: string; label: string; statement?: string | null; created_at: string };
const types = ["SOURCE","DOCUMENT","DOCUMENT_VERSION","EXCERPT","PERSON","ORGANIZATION","PLACE","EVENT","CLAIM","HYPOTHESIS","RELATIONSHIP","RESOLUTION","AUDIT_FINDING"];
const defaultStatus: Record<string,string> = { SOURCE:"UNASSESSED",DOCUMENT:"UNASSESSED",DOCUMENT_VERSION:"UNASSESSED",EXCERPT:"UNASSESSED",PERSON:"CANDIDATE",ORGANIZATION:"CANDIDATE",PLACE:"CANDIDATE",EVENT:"CANDIDATE",CLAIM:"DRAFT",HYPOTHESIS:"DRAFT",RELATIONSHIP:"CANDIDATE",RESOLUTION:"OPEN",AUDIT_FINDING:"OPEN" };

export default function EvidenceRegister() {
  const [records,setRecords] = useState<RecordItem[]>([]);
  const [type,setType] = useState("SOURCE");
  const [label,setLabel] = useState("");
  const [statement,setStatement] = useState("");
  const [rationale,setRationale] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  async function load() {
    const r=await fetch("/api/evidence",{cache:"no-store"});
    if(!r.ok){setError("Bewijsregister niet beschikbaar.");return;}
    const d=await r.json();setRecords(d.records??[]);
  }
  useEffect(()=>{void load();},[]);
  async function create(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");
    const r=await fetch("/api/evidence",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({object_type:type,status:defaultStatus[type],label,statement,rationale})});
    setBusy(false);
    if(!r.ok){setError("Registratie geweigerd. Controleer de velden en beveiligingsconfiguratie.");return;}
    setLabel("");setStatement("");setRationale("");await load();
  }
  return <section style={{marginTop:36}}>
    <h2>Bronnen, bewijs en onderzoeksobjecten</h2>
    <p>Elke registratie behoudt een eigen ID, type, status, onderbouwing en auditspoor. Nog niet automatisch gekoppeld aan het bestaande archief.</p>
    <form onSubmit={create} style={{display:"grid",gap:10,background:"#1c2633",padding:18,borderRadius:12}}>
      <h3>Onderzoeksobject registreren</h3>
      <select value={type} onChange={e=>setType(e.target.value)}>{types.map(x=><option key={x}>{x}</option>)}</select>
      <input required placeholder="Naam / label / documenttitel" value={label} onChange={e=>setLabel(e.target.value)}/>
      <textarea placeholder="Letterlijke claim of korte omschrijving; scheid waarneming van interpretatie" rows={3} value={statement} onChange={e=>setStatement(e.target.value)}/>
      <input required placeholder="Reden voor registratie (audit)" value={rationale} onChange={e=>setRationale(e.target.value)}/>
      <button disabled={busy}>{busy?"Opslaan…":"Onderzoeksobject registreren"}</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    <p>{records.length} geregistreerde objecten</p>
    <div style={{display:"grid",gap:10}}>
      {records.map(r=><article key={r.id} style={{background:"#1c2633",padding:14,borderRadius:10}}>
        <strong>{r.label}</strong><p>{r.statement}</p><small>{r.id} · {r.object_type} · {r.status} · {new Date(r.created_at).toLocaleString("nl-NL")}</small>
      </article>)}
      {records.length===0&&<p>Geen onderzoeksobjecten geregistreerd.</p>}
    </div>
  </section>;
}
