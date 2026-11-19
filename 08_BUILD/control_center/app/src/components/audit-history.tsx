"use client";

import { useEffect, useState } from "react";

type AuditEvent = { id: string; entity_type: string; entity_id: string; action: string; rationale: string; created_at: string };
export default function AuditHistory() {
  const [events,setEvents]=useState<AuditEvent[]>([]);
  const [error,setError]=useState("");
  useEffect(()=>{fetch("/api/audit",{cache:"no-store"}).then(async r=>{if(!r.ok)throw new Error();return r.json();}).then(d=>setEvents(d.events??[])).catch(()=>setError("Auditgeschiedenis niet beschikbaar."));},[]);
  return <section style={{marginTop:36}}>
    <h2>Auditgeschiedenis</h2>
    <p>Automatisch geregistreerde wijzigingen. Dit register is append-only; gebeurtenissen kunnen niet via de applicatie worden aangepast of verwijderd.</p>
    {error&&<p role="alert">{error}</p>}
    <div style={{display:"grid",gap:8}}>
      {events.map(e=><article key={e.id} style={{background:"#1c2633",padding:12,borderRadius:8}}>
        <strong>{e.action} · {e.entity_type}</strong>
        <p>{e.rationale}</p>
        <small>{e.entity_id} · {new Date(e.created_at).toLocaleString("nl-NL")}</small>
      </article>)}
      {events.length===0&&!error&&<p>Nog geen auditgebeurtenissen.</p>}
    </div>
  </section>;
}
