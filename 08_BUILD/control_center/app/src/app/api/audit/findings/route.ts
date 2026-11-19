import {NextResponse} from "next/server";
import {createHash} from "node:crypto";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
type Evidence={id:string;object_type:string;status:string;label:string;aliases?:string[];source_refs?:string[];evidence_refs?:string[];payload?:Record<string,unknown>};
type Edge={id:string;evidence_refs?:string[]};
type Conflict={id:string;position_a?:{evidence_refs?:string[]};position_b?:{evidence_refs?:string[]};resolution?:{evidence_refs?:string[]}|null};
type Candidate={finding_type:string;target_ids:string[];evidence_refs:string[];source_refs:string[];label:string;statement:string;method:string;matched_name?:string};
async function owner(){const ownerId=process.env.CONTROL_CENTER_OWNER_USER_ID;if(!ownerId)return null;const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();return !error&&user?.id===ownerId?{supabase,user}:null;}
function norm(value:string){return value.normalize("NFKD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
function findingId(key:string){return "AF-"+createHash("sha256").update(key).digest("hex").slice(0,24).toUpperCase();}
async function readAll<T>(supabase:Awaited<ReturnType<typeof createClient>>,table:"evidence_objects"|"relationship_edges"|"research_conflicts",fields:string,ownerId:string):Promise<T[]>{
 const rows:T[]=[];
 for(let offset=0;offset<10000;offset+=1000){
  const {data,error}=await supabase.from(table).select(fields).eq("owner_id",ownerId).order("id").range(offset,offset+999);
  if(error)throw new Error("AUDIT_SOURCE_READ_FAILED:"+table);
  const page=(data??[]) as T[];rows.push(...page);if(page.length<1000)return rows;
 }
 throw new Error("AUDIT_SOURCE_LIMIT_EXCEEDED:"+table);
}
export async function GET(){
 const a=await owner();if(!a)return NextResponse.json({error:"NOT_AUTHORIZED"},{status:401});
 const {data,error}=await a.supabase.from("evidence_objects").select("id,status,label,statement,payload,evidence_refs,source_refs,created_at,updated_at").eq("owner_id",a.user.id).eq("object_type","AUDIT_FINDING").order("created_at",{ascending:false}).limit(1000);
 if(error)return NextResponse.json({error:"AUDIT_FINDINGS_READ_FAILED"},{status:500});
 return NextResponse.json({findings:data},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req:Request){
 if(!process.env.CONTROL_CENTER_ORIGIN||req.headers.get("origin")!==process.env.CONTROL_CENTER_ORIGIN)return NextResponse.json({error:"ORIGIN_REJECTED"},{status:403});
 const a=await owner();if(!a)return NextResponse.json({error:"NOT_AUTHORIZED"},{status:401});
 let body:Record<string,unknown>;try{body=await req.json();}catch{return NextResponse.json({error:"INVALID_JSON"},{status:400});}
 const rationale=String(body.change_rationale??"").trim();if(!rationale)return NextResponse.json({error:"CHANGE_RATIONALE_REQUIRED"},{status:400});
 let records:Evidence[],edges:Edge[],conflicts:Conflict[];
 try{[records,edges,conflicts]=await Promise.all([
  readAll<Evidence>(a.supabase,"evidence_objects","id,object_type,status,label,aliases,source_refs,evidence_refs,payload",a.user.id),
  readAll<Edge>(a.supabase,"relationship_edges","id,evidence_refs",a.user.id),
  readAll<Conflict>(a.supabase,"research_conflicts","id,position_a,position_b,resolution",a.user.id)
 ]);}catch{return NextResponse.json({error:"AUDIT_SOURCE_READ_FAILED_OR_LIMIT_EXCEEDED"},{status:503});}
 const existing=records.filter(x=>x.object_type==="AUDIT_FINDING");
 const existingKeys=new Set(existing.map(x=>x.payload?.finding_key).filter((x):x is string=>typeof x==="string"));
 const candidates=new Map<string,Candidate>();
 const entityTypes=["PERSON","ORGANIZATION","PLACE"];
 const names=new Map<string,Set<string>>();
 for(const entity of records.filter(x=>entityTypes.includes(x.object_type))){
  const variants=[entity.label,...(Array.isArray(entity.aliases)?entity.aliases:[])].filter((x):x is string=>typeof x==="string").map(norm).filter(Boolean);
  for(const variant of new Set(variants)){const key=entity.object_type+":"+variant;const ids=names.get(key)??new Set<string>();ids.add(entity.id);names.set(key,ids);}
 }
 for(const [nameKey,idSet] of names){
  const ids=[...idSet].sort();if(ids.length<2)continue;
  const key="POSSIBLE_DUPLICATE_ENTITY:"+nameKey+":"+ids.join(":");
  const entities=records.filter(x=>ids.includes(x.id));
  candidates.set(key,{finding_type:"POSSIBLE_DUPLICATE_ENTITY",target_ids:ids,matched_name:nameKey.split(":").slice(1).join(":"),evidence_refs:[...new Set(entities.flatMap(x=>x.evidence_refs??[]))],source_refs:[...new Set(entities.flatMap(x=>x.source_refs??[]))],label:"Mogelijke dubbele entiteit",statement:"Exacte overeenkomst in genormaliseerde naam of alias. Dit is uitsluitend een kandidaat; geen identiteitsfusie of automatische samenvoeging.",method:"EXACT_NORMALIZED_LABEL_OR_ALIAS"});
 }
 for(const claim of records.filter(x=>["CLAIM","HYPOTHESIS"].includes(x.object_type)&&["SUPPORTED","STRONGLY_SUPPORTED","PROBABLE","APPROVED_FOR_PUBLICATION"].includes(x.status)&&(!Array.isArray(x.evidence_refs)||x.evidence_refs.length===0))){
  const key="POTENTIAL_UNSUPPORTED_CLAIM:"+claim.id;
  candidates.set(key,{finding_type:"POTENTIAL_UNSUPPORTED_CLAIM",target_ids:[claim.id],evidence_refs:[],source_refs:claim.source_refs??[],label:"Claim zonder bewijsreferentie",statement:"Claim heeft een ondersteunende status maar geen gekoppelde bewijsreferenties. Controleer of dit een mogelijke false positive is.",method:"SUPPORTED_STATUS_WITHOUT_EVIDENCE_REFERENCE"});
 }
 const used=new Set<string>();
 for(const item of records.filter(x=>x.object_type!=="AUDIT_FINDING"))for(const ref of [...(item.evidence_refs??[]),...(item.source_refs??[])])used.add(ref);
 for(const edge of edges)for(const ref of edge.evidence_refs??[])used.add(ref);
 for(const conflict of conflicts)for(const ref of [...(conflict.position_a?.evidence_refs??[]),...(conflict.position_b?.evidence_refs??[]),...(conflict.resolution?.evidence_refs??[])])used.add(ref);
 for(const item of records.filter(x=>["SOURCE","DOCUMENT","DOCUMENT_VERSION","EXCERPT"].includes(x.object_type)&&["EXTRACTED","VERIFIED","CONFIRMED"].includes(x.status)&&!used.has(x.id))){
  const key="POTENTIAL_UNLINKED_EVIDENCE:"+item.id;
  candidates.set(key,{finding_type:"POTENTIAL_UNLINKED_EVIDENCE",target_ids:[item.id],evidence_refs:[item.id],source_refs:item.source_refs??[],label:"Mogelijk niet gekoppeld bewijs",statement:"Dit geëxtraheerde of geverifieerde bronobject is niet gekoppeld aan een claim, relatie of conflict. Controleer of een relevante relatie ontbreekt; niet automatisch als false negative aangemerkt.",method:"VERIFIED_OBJECT_WITHOUT_GRAPH_REFERENCE"});
 }
 let created=0,skipped=0;
 for(const [key,candidate] of candidates){
  if(existingKeys.has(key)){skipped++;continue;}
  const id=findingId(key);
  const payload={finding_key:key,...candidate,generated_at:new Date().toISOString(),audit_version:"1.0"};
  const {error}=await a.supabase.from("evidence_objects").insert({id,owner_id:a.user.id,object_type:"AUDIT_FINDING",status:"OPEN",label:candidate.label,statement:candidate.statement,aliases:[],assessment:{},source_refs:candidate.source_refs,evidence_refs:candidate.evidence_refs,payload,change_rationale:rationale});
  if(error){if(error.code==="23505"){skipped++;continue;}return NextResponse.json({error:"AUDIT_FINDING_CREATE_FAILED",finding_key:key},{status:500});}
  created++;existingKeys.add(key);
 }
 return NextResponse.json({created,already_present:skipped,candidates:candidates.size,method:"CANDIDATE_ONLY_NO_AUTO_MERGE_OR_REJECTION"},{headers:{"Cache-Control":"no-store"}});
}
