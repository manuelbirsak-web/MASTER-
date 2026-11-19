import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export async function PATCH(req:Request,context:{params:Promise<{id:string}>}){
 if(!process.env.CONTROL_CENTER_ORIGIN||req.headers.get("origin")!==process.env.CONTROL_CENTER_ORIGIN)return NextResponse.json({error:"ORIGIN_REJECTED"},{status:403});
 const ownerId=process.env.CONTROL_CENTER_OWNER_USER_ID;if(!ownerId)return NextResponse.json({error:"OWNER_NOT_CONFIGURED"},{status:503});
 const supabase=await createClient();const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user||user.id!==ownerId)return NextResponse.json({error:"NOT_AUTHORIZED"},{status:401});
 let b:Record<string,unknown>;try{b=await req.json();}catch{return NextResponse.json({error:"INVALID_JSON"},{status:400});}
 const status=String(b.status??""),relevance=String(b.relevance_status??""),note=String(b.reviewer_note??"").trim(),reason=String(b.change_rationale??"").trim(),expected=String(b.expected_updated_at??"");
 if(!["OPEN","TRIAGED","IN_PROGRESS","REASSESSED","NOT_RELEVANT","BLOCKED"].includes(status)||!["UNASSESSED","RELEVANT","NOT_RELEVANT"].includes(relevance)||!reason||!expected)return NextResponse.json({error:"INVALID_REASSESSMENT_UPDATE"},{status:400});
 const refs=Array.isArray(b.reviewed_evidence_refs)?[...new Set(b.reviewed_evidence_refs.map(String))]:[];
 if(status==="REASSESSED"&&(relevance!=="RELEVANT"||!note||!refs.length))return NextResponse.json({error:"REASSESSMENT_REQUIRES_RELEVANCE_NOTE_AND_EVIDENCE"},{status:422});
 if(status==="NOT_RELEVANT"&&(relevance!=="NOT_RELEVANT"||!note))return NextResponse.json({error:"NOT_RELEVANT_REQUIRES_EXPLANATION"},{status:422});
 const {id}=await context.params;
 const {data:current,error:readError}=await supabase.from("reassessment_queue").select("id,owner_id,updated_at").eq("id",id).eq("owner_id",user.id).single();
 if(readError||!current)return NextResponse.json({error:"REASSESSMENT_ITEM_NOT_FOUND"},{status:404});
 if(current.updated_at!==expected)return NextResponse.json({error:"STALE_REASSESSMENT_ITEM",current_updated_at:current.updated_at},{status:409});
 if(refs.length){const {data:rows,error}=await supabase.from("evidence_objects").select("id").in("id",refs);if(error||rows?.length!==refs.length)return NextResponse.json({error:"REASSESSMENT_EVIDENCE_REFERENCE_NOT_FOUND"},{status:422});}
 const {data,error}=await supabase.from("reassessment_queue").update({status,relevance_status:relevance,reviewer_note:note||null,reviewed_evidence_refs:refs,change_rationale:reason,updated_at:new Date().toISOString()}).eq("id",id).eq("owner_id",user.id).eq("updated_at",expected).select("id,status,relevance_status,reviewer_note,reviewed_evidence_refs,updated_at").maybeSingle();
 if(error)return NextResponse.json({error:"REASSESSMENT_UPDATE_FAILED"},{status:500});if(!data)return NextResponse.json({error:"STALE_REASSESSMENT_ITEM"},{status:409});
 return NextResponse.json({item:data},{headers:{"Cache-Control":"no-store"}});
}
