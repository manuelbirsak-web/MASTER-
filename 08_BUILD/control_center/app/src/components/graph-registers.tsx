"use client";
import {useEffect,useState} from "react";
type Edge={id:string;edge_type:string;source_id:string;target_id:string;status:string;evidence_refs:string[];rationale:string};
type Group={id:string;dependency_type:string;member_source_ids:string[];origin_source_ids:string[];independence_assessment:string;rationale:string};
export default function GraphRegisters(){
 const [edges,setEdges]=useState<Edge[]>([]);const [groups,setGroups]=useState<Group[]>([]);const [error,setError]=useState("");
 const [edgeType,setEdgeType]=useState("RELATED_TO");const [source,setSource]=useState("");const [target,setTarget]=useState("");const [refs,setRefs]=useState("");const [edgeReason,setEdgeReason]=useState("");const [edgeChange,setEdgeChange]=useState("");
 const [depType,setDepType]=useState("COPY");const [members,setMembers]=useState("");const [origins,setOrigins]=useState("");const [depReason,setDepReason]=useState("");const [depChange,setDepChange]=useState("");
 async function load(){const [a,b]=await Promise.all([fetch("/api/relationships",{cache:"no-store"}),fetch("/api/dependencies",{cache:"no-store"})]);if(!a.ok||!b.ok){setError("Relatie- of afhankelijkheidsregister niet beschikbaar.");return;}const x=await a.json(),y=await b.json();setEdges(x.edges??[]);setGroups(y.groups??[]);}
 useEffect(()=>{void load();},[]);
 async function submit(path:string,body:unknown){setError("");const r=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});if(!r.ok){setError("Opslaan geweigerd. Controleer ID's, bewijsreferenties en rationale.");return;}await load();}
 const split=(s:string)=>s.split(",").map(x=>x.trim()).filter(Boolean);
 return <section style={{marginTop:36}}><h2>Relaties en bronafhankelijkheden</h2>
 <form onSubmit={e=>{e.preventDefault();void submit("/api/relationships",{edge_type:edgeType,source_id:source,target_id:target,evidence_refs:split(refs),rationale:edgeReason,change_rationale:edgeChange});}} style={{display:"grid",gap:8,background:"#1c2633",padding:16,borderRadius:10}}>
 <h3>Relatie vastleggen</h3><select value={edgeType} onChange={e=>setEdgeType(e.target.value)}>{["MENTIONS","SUPPORTS","CONTRADICTS","DERIVED_FROM","DUPLICATE_OF","POSSIBLE_SAME_PERSON","SAME_PERSON_AS","RELATED_TO","PARTICIPATED_IN","LOCATED_AT","OCCURRED_ON","SUPERSEDES"].map(x=><option key={x}>{x}</option>)}</select>
 <input required placeholder="Bronobject-ID" value={source} onChange={e=>setSource(e.target.value)}/><input required placeholder="Doelobject-ID" value={target} onChange={e=>setTarget(e.target.value)}/>
 <input required placeholder="Bewijsreferenties (komma's)" value={refs} onChange={e=>setRefs(e.target.value)}/><input required placeholder="Waarom ondersteunt bewijs deze relatie?" value={edgeReason} onChange={e=>setEdgeReason(e.target.value)}/><input required placeholder="Reden voor registratie (audit)" value={edgeChange} onChange={e=>setEdgeChange(e.target.value)}/><button>Relatie registreren</button></form>
 <form onSubmit={e=>{e.preventDefault();void submit("/api/dependencies",{dependency_type:depType,member_source_ids:split(members),origin_source_ids:split(origins),independence_assessment:"UNASSESSED",rationale:depReason,change_rationale:depChange});}} style={{display:"grid",gap:8,background:"#1c2633",padding:16,borderRadius:10,marginTop:14}}>
 <h3>Bronafhankelijkheid vastleggen</h3><select value={depType} onChange={e=>setDepType(e.target.value)}>{["COPY","TRANSCRIPTION","DERIVATIVE_INDEX","SHARED_UPSTREAM_RECORD","QUOTED_OR_REPEATED_SOURCE","UNKNOWN_DEPENDENCY"].map(x=><option key={x}>{x}</option>)}</select>
 <input required placeholder="Betrokken bron-ID's (komma's)" value={members} onChange={e=>setMembers(e.target.value)}/><input required placeholder="Oorspronkelijke bron-ID's (komma's)" value={origins} onChange={e=>setOrigins(e.target.value)}/><input required placeholder="Onderbouwing van afhankelijkheid" value={depReason} onChange={e=>setDepReason(e.target.value)}/><input required placeholder="Reden voor registratie (audit)" value={depChange} onChange={e=>setDepChange(e.target.value)}/><button>Afhankelijkheid registreren</button></form>
 {error&&<p role="alert">{error}</p>}<h3>Geregistreerde relaties ({edges.length})</h3>{edges.map(e=><p key={e.id}>{e.id}: {e.source_id} —{e.edge_type}→ {e.target_id} · {e.status}</p>)}<h3>Bronafhankelijkheden ({groups.length})</h3>{groups.map(g=><p key={g.id}>{g.id}: {g.dependency_type} · {g.member_source_ids.join(", ")} → oorsprong: {g.origin_source_ids.join(", ")}</p>)}
 </section>;
}
