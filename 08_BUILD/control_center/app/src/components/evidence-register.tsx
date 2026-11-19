"use client";

import { useEffect, useState } from "react";

type RecordItem = {
  id: string;
  object_type: string;
  status: string;
  label: string;
  statement?: string | null;
  created_at: string;
  updated_at: string;
  assessment?: Record<string, unknown>;
};
type ReviewDraft = { status: string; rationale: string; ratingValue: string; ratingScale: string; ratingText: string; ratingSourceRef: string };
const types = ["SOURCE","DOCUMENT","DOCUMENT_VERSION","EXCERPT","PERSON","ORGANIZATION","PLACE","EVENT","CLAIM","HYPOTHESIS","RELATIONSHIP","RESOLUTION","AUDIT_FINDING"];
const defaultStatus: Record<string,string> = { SOURCE:"UNASSESSED",DOCUMENT:"UNASSESSED",DOCUMENT_VERSION:"UNASSESSED",EXCERPT:"UNASSESSED",PERSON:"CANDIDATE",ORGANIZATION:"CANDIDATE",PLACE:"CANDIDATE",EVENT:"CANDIDATE",CLAIM:"DRAFT",HYPOTHESIS:"DRAFT",RELATIONSHIP:"CANDIDATE",RESOLUTION:"OPEN",AUDIT_FINDING:"OPEN" };
const statuses: Record<string,string[]> = {
  SOURCE:["UNASSESSED","EXTRACTED","VERIFIED","CONFIRMED","INFERRED","UNCERTAIN","CONFLICTING","REJECTED_WITH_REASON","SUPERSEDED"],
  DOCUMENT:["UNASSESSED","EXTRACTED","VERIFIED","CONFIRMED","INFERRED","UNCERTAIN","CONFLICTING","REJECTED_WITH_REASON","SUPERSEDED"],
  DOCUMENT_VERSION:["UNASSESSED","EXTRACTED","VERIFIED","CONFIRMED","INFERRED","UNCERTAIN","CONFLICTING","REJECTED_WITH_REASON","SUPERSEDED"],
  EXCERPT:["UNASSESSED","EXTRACTED","VERIFIED","CONFIRMED","INFERRED","UNCERTAIN","CONFLICTING","REJECTED_WITH_REASON","SUPERSEDED"],
  CLAIM:["DRAFT","SUPPORTED","STRONGLY_SUPPORTED","PROBABLE","POSSIBLE","CONTESTED","UNRESOLVED","REJECTED","APPROVED_FOR_PUBLICATION","SUPERSEDED"],
  HYPOTHESIS:["DRAFT","SUPPORTED","STRONGLY_SUPPORTED","PROBABLE","POSSIBLE","CONTESTED","UNRESOLVED","REJECTED","APPROVED_FOR_PUBLICATION","SUPERSEDED"],
  PERSON:["CANDIDATE","IDENTIFIED","CONFIRMED","CONTESTED","SUPERSEDED"],
  ORGANIZATION:["CANDIDATE","IDENTIFIED","CONFIRMED","CONTESTED","SUPERSEDED"],
  PLACE:["CANDIDATE","IDENTIFIED","CONFIRMED","CONTESTED","SUPERSEDED"],
  EVENT:["CANDIDATE","IDENTIFIED","CONFIRMED","CONTESTED","SUPERSEDED"],
  RELATIONSHIP:["CANDIDATE","SUPPORTED","STRONGLY_SUPPORTED","CONFIRMED","CONTESTED","REJECTED_WITH_REASON","SUPERSEDED"],
  RESOLUTION:["DRAFT","OPEN","RESOLVED","BLOCKED","SUPERSEDED"],
  AUDIT_FINDING:["OPEN","TRIAGED","IN_PROGRESS","BLOCKED","VERIFIED","CLOSED","SUPERSEDED"]
};

export default function EvidenceRegister() {
  const [records,setRecords] = useState<RecordItem[]>([]);
  const [drafts,setDrafts] = useState<Record<string,ReviewDraft>>({});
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
  function draftFor(record: RecordItem): ReviewDraft {
    return drafts[record.id] ?? { status:record.status, rationale:"", ratingValue:"", ratingScale:"", ratingText:"", ratingSourceRef:"" };
  }
  function setDraft(id:string, patch:Partial<ReviewDraft>) {
    const current = drafts[id] ?? { status:records.find(x=>x.id===id)?.status ?? "UNASSESSED", rationale:"", ratingValue:"", ratingScale:"", ratingText:"", ratingSourceRef:"" };
    setDrafts(old=>({...old,[id]:{...current,...patch}}));
  }
  async function create(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");
    const r=await fetch("/api/evidence",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({object_type:type,status:defaultStatus[type],label,statement,rationale})});
    setBusy(false);
    if(!r.ok){setError("Registratie geweigerd. Controleer de velden en beveiligingsconfiguratie.");return;}
    setLabel("");setStatement("");setRationale("");await load();
  }
  async function review(record:RecordItem,e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();const draft=draftFor(record);
    if(!draft.rationale.trim()){setError("Een wijzigingsreden is verplicht.");return;}
    const hasRating=!!draft.ratingValue.trim()||!!draft.ratingScale.trim()||!!draft.ratingText.trim();
    if(hasRating&&(!draft.ratingValue.trim()||!draft.ratingScale.trim()||!draft.ratingText.trim())){setError("Vul bij een bronwaardering zowel waarde, schaal als oorspronkelijke tekst in.");return;}
    const body:Record<string,unknown>={status:draft.status,change_rationale:draft.rationale,expected_updated_at:record.updated_at};
    if(hasRating)body.raw_rating={value:Number(draft.ratingValue),scale_max:Number(draft.ratingScale),source_text:draft.ratingText,source_ref:draft.ratingSourceRef.trim()||undefined};
    setBusy(true);setError("");
    const response=await fetch("/api/evidence/"+encodeURIComponent(record.id),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    setBusy(false);
    if(response.status===409){setError("Dit bewijsstuk is intussen gewijzigd. Ververs het register en beoordeel opnieuw.");await load();return;}
    if(!response.ok){setError("Beoordeling niet opgeslagen. Controleer status, bronwaardering en beveiligingsconfiguratie.");return;}
    setDrafts(old=>({...old,[record.id]:{status:draft.status,rationale:"",ratingValue:"",ratingScale:"",ratingText:"",ratingSourceRef:""}}));
    await load();
  }
  return <section style={{marginTop:36}}>
    <h2>Bronnen, bewijs en onderzoeksobjecten</h2>
    <p>Elke registratie behoudt een eigen ID, status, onderbouwing en auditspoor. Bewijsreferenties worden aangevuld, niet stilzwijgend vervangen.</p>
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
      {records.map(record=>{
        const draft=draftFor(record);
        const rawRatings=(Array.isArray(record.assessment?.raw_ratings)?record.assessment?.raw_ratings:record.assessment?.raw_rating?[record.assessment.raw_rating]:[]) as Array<{value?:number;scale_max?:number;source_text?:string;source_ref?:string|null;recorded_at?:string}>;
        return <article key={record.id} style={{background:"#1c2633",padding:14,borderRadius:10}}>
          <strong>{record.label}</strong><p>{record.statement}</p>
          <small>{record.id} · {record.object_type} · {record.status} · {new Date(record.created_at).toLocaleString("nl-NL")}</small>
          {rawRatings.map((rating,index)=><p key={index}>Bronwaardering {index+1}: {rating.value}/{rating.scale_max} — {rating.source_text} {rating.source_ref&&<span>· Bron: {rating.source_ref}</span>} <small>(niet gekalibreerd)</small></p>)}
          <form onSubmit={e=>void review(record,e)} style={{display:"grid",gap:8,marginTop:12,borderTop:"1px solid #405064",paddingTop:12}}>
            <strong>Bewijs beoordelen / verrijken</strong>
            <select value={draft.status} onChange={e=>setDraft(record.id,{status:e.target.value})}>
              {(statuses[record.object_type]??[]).map(status=><option key={status} value={status}>{status}</option>)}
            </select>
            <input required placeholder="Reden voor wijziging (audit)" value={draft.rationale} onChange={e=>setDraft(record.id,{rationale:e.target.value})}/>
            <small>Optioneel: leg een oorspronkelijke bronwaardering vast zonder deze om te rekenen.</small>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
              <input type="number" min="0" step="any" placeholder="Waarde, bv. 4" value={draft.ratingValue} onChange={e=>setDraft(record.id,{ratingValue:e.target.value})}/>
              <input type="number" min="0.0001" step="any" placeholder="Schaal, bv. 5" value={draft.ratingScale} onChange={e=>setDraft(record.id,{ratingScale:e.target.value})}/>
            </div>
            <input placeholder="Oorspronkelijke waarderingstekst" value={draft.ratingText} onChange={e=>setDraft(record.id,{ratingText:e.target.value})}/>
            <input placeholder="Bron-ID of bronverwijzing (optioneel)" value={draft.ratingSourceRef} onChange={e=>setDraft(record.id,{ratingSourceRef:e.target.value})}/>
            <button disabled={busy}>Beoordeling opslaan</button>
          </form>
        </article>;
      })}
      {records.length===0&&<p>Geen onderzoeksobjecten geregistreerd.</p>}
    </div>
  </section>;
}
