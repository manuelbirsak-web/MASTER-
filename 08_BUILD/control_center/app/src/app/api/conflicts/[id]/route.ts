import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export async function PATCH(req:Request,context:{params:Promise<{id:string}>}){
 if(!process.env.CONTROL_CENTER_ORIGIN||req.headers.get("origin")!==process.env.CONTROL_CENTER_ORIGIN)return NextResponse.json({error:"ORIGIN_REJECTED"},{status:403});
 const ownerId=process.env.CONTROL_CENTER_OWNER_USER_ID;if(!ownerId)return NextResponse.json({error:"OWNER_NOT_CONFIGURED"},{status:503});
 const supabase=await createClient();const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user||user.id!==ownerId)return NextResponse.json({error:"NOT_AUTHORIZED"},{status:401});
 let b:Record<string,unknown>;try{b=await req.json();}catch{return NextResponse.json({error:"INVALID_JSON"},{status:400});}
 const status=String(b.status??""),reason=String(b.change_rationale??"").trim(),expected=String(b.expected_updated_at??"");
 if(!["OPEN","UNDER_REVIEW","RESOLVED","UNRESOLVED","BLOCKED","SUPERSEDED"].includes(status)||!reason||!expected)return NextResponse.json({error:"INVALID_CONFLICT_TRANSITION"},{status:400});
 const {id}=await context.params;
 const {data:current,error:readError}=await supabase.from("research_conflicts").select("id,owner_id,status,resolution,updated_at").eq("id",id).eq("owner_id",user.id).single();
 if(readError||!current)return NextResponse.json({error:"CONFLICT_NOT_FOUND"},{status:404});
 if(current.updated_at!==expected)return NextResponse.json({error:"STALE_CONFLICT_VERSION",current_updated_at:current.updated_at},{status:409});
 let resolution=current.resolution as Record<string,unknown>|null;
 if(status==="RESOLVED"){
  const supplied=b.resolution as Record<string,unknown>|undefined;
  const conclusion=String(supplied?.conclusion??"").trim();
  const refs=Array.isArray(supplied?.evidence_refs)?[...new Set(supplied!.evidence_refs.map(String))]:[];
  if(!conclusion||!refs.length)return NextResponse.json({error:"RESOLUTION_REQUIRES_EVIDENCE"},{status:422});
  const {data:evidenceRows,error:evidenceError}=await supabase.from("evidence_objects").select("id").in("id",refs);
  if(evidenceError||evidenceRows?.length!==refs.length)return NextResponse.json({error:"RESOLUTION_EVIDENCE_REFERENCE_NOT_FOUND"},{status:422});
  const history=Array.isArray(resolution?.history)?[...(resolution!.history as unknown[])]:[];
  if(resolution&&typeof resolution.conclusion==="string"&&Array.isArray(resolution.evidence_refs)){
    history.push({conclusion:resolution.conclusion,evidence_refs:resolution.evidence_refs,recorded_at:resolution.recorded_at??current.updated_at});
  }
  resolution={conclusion,evidence_refs:refs,recorded_at:new Date().toISOString(),history};
 }
 const {data,error}=await supabase.from("research_conflicts").update({status,resolution,change_rationale:reason,updated_at:new Date().toISOString()}).eq("id",id).eq("owner_id",user.id).eq("updated_at",expected).select("id,status,resolution,updated_at").maybeSingle();
 if(error)return NextResponse.json({error:"CONFLICT_UPDATE_FAILED"},{status:500});
 if(!data)return NextResponse.json({error:"STALE_CONFLICT_VERSION"},{status:409});
 return NextResponse.json({conflict:data},{headers:{"Cache-Control":"no-store"}});
}
