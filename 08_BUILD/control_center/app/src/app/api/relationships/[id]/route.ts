import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const edgeTypes=["MENTIONS","SUPPORTS","CONTRADICTS","DERIVED_FROM","DUPLICATE_OF","POSSIBLE_SAME_PERSON","SAME_PERSON_AS","RELATED_TO","PARTICIPATED_IN","LOCATED_AT","OCCURRED_ON","SUPERSEDES"];
const states=["CANDIDATE","SUPPORTED","STRONGLY_SUPPORTED","CONFIRMED","CONTESTED","REJECTED_WITH_REASON","SUPERSEDED"];
async function authorized(){const ownerId=process.env.CONTROL_CENTER_OWNER_USER_ID;if(!ownerId)return null;const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();return !error&&user?.id===ownerId?{supabase,user}:null;}
export async function PATCH(req:Request,context:{params:Promise<{id:string}>}){
 if(!process.env.CONTROL_CENTER_ORIGIN||req.headers.get("origin")!==process.env.CONTROL_CENTER_ORIGIN)return NextResponse.json({error:"ORIGIN_REJECTED"},{status:403});
 const a=await authorized();if(!a)return NextResponse.json({error:"NOT_AUTHORIZED"},{status:401});
 let b:Record<string,unknown>;try{b=await req.json();}catch{return NextResponse.json({error:"INVALID_JSON"},{status:400});}
 const reason=String(b.change_rationale??"").trim(),expected=String(b.expected_updated_at??"");
 if(!reason||!expected)return NextResponse.json({error:"CHANGE_RATIONALE_AND_EXPECTED_UPDATED_AT_REQUIRED"},{status:400});
 const {id}=await context.params;
 const {data:current,error:readError}=await a.supabase.from("relationship_edges").select("id,owner_id,edge_type,source_id,target_id,status,evidence_refs,contradicting_evidence_refs,rejection_reason,rationale,valid_from,valid_to,updated_at").eq("id",id).eq("owner_id",a.user.id).single();
 if(readError||!current)return NextResponse.json({error:"RELATIONSHIP_NOT_FOUND"},{status:404});
 if(current.updated_at!==expected)return NextResponse.json({error:"STALE_RELATIONSHIP_VERSION",current_updated_at:current.updated_at},{status:409});
 const nextStatus=String(b.status??current.status);
 const nextType=String(b.edge_type??current.edge_type);
 const refs=Array.isArray(b.evidence_refs)?[...new Set([...current.evidence_refs,...b.evidence_refs.map(String)])]:current.evidence_refs;
 const counter=Array.isArray(b.contradicting_evidence_refs)?[...new Set([...(current.contradicting_evidence_refs??[]),...b.contradicting_evidence_refs.map(String)])]:(current.contradicting_evidence_refs??[]);
 const rationale=String(b.rationale??current.rationale).trim();
 const rejection=String(b.rejection_reason??current.rejection_reason??"").trim();
 const validFrom=b.valid_from===undefined?current.valid_from:b.valid_from;
 const validTo=b.valid_to===undefined?current.valid_to:b.valid_to;
 if(!edgeTypes.includes(nextType)||!states.includes(nextStatus)||!rationale||!refs.length)return NextResponse.json({error:"INVALID_RELATIONSHIP_UPDATE"},{status:400});
 if(nextStatus==="CONTESTED"&&!counter.length)return NextResponse.json({error:"CONTESTED_REQUIRES_COUNTER_EVIDENCE"},{status:422});
 if(nextStatus==="REJECTED_WITH_REASON"&&!rejection)return NextResponse.json({error:"REJECTION_REASON_REQUIRED"},{status:422});
 if(validFrom&&validTo&&String(validTo)<String(validFrom))return NextResponse.json({error:"INVALID_VALIDITY_RANGE"},{status:422});
 const evidenceIds=[...new Set([...refs,...counter])];
 const {data:evidenceRows,error:evidenceError}=await a.supabase.from("evidence_objects").select("id").in("id",evidenceIds);
 if(evidenceError||evidenceRows?.length!==evidenceIds.length)return NextResponse.json({error:"UNKNOWN_EVIDENCE_REFERENCE"},{status:422});
 const {data,error}=await a.supabase.from("relationship_edges").update({
  edge_type:nextType,status:nextStatus,evidence_refs:refs,contradicting_evidence_refs:counter,
  rejection_reason:rejection||null,rationale,valid_from:validFrom,valid_to:validTo,
  change_rationale:reason,updated_at:new Date().toISOString()
 }).eq("id",id).eq("owner_id",a.user.id).eq("updated_at",expected)
 .select("id,edge_type,source_id,target_id,status,evidence_refs,contradicting_evidence_refs,rejection_reason,rationale,valid_from,valid_to,updated_at").maybeSingle();
 if(error)return NextResponse.json({error:"RELATIONSHIP_UPDATE_FAILED"},{status:500});
 if(!data)return NextResponse.json({error:"STALE_RELATIONSHIP_VERSION"},{status:409});
 return NextResponse.json({edge:data},{headers:{"Cache-Control":"no-store"}});
}
