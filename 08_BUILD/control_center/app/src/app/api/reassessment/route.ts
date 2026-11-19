import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
async function authorized(){const ownerId=process.env.CONTROL_CENTER_OWNER_USER_ID;if(!ownerId)return null;const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();return !error&&user?.id===ownerId?{supabase,user}:null;}
export async function GET(){const a=await authorized();if(!a)return NextResponse.json({error:"NOT_AUTHORIZED"},{status:401});const {data,error}=await a.supabase.from("reassessment_queue").select("id,trigger_type,trigger_id,target_type,target_id,reason,relevance_status,status,reviewer_note,reviewed_evidence_refs,created_at,updated_at").order("created_at",{ascending:false}).limit(1000);if(error)return NextResponse.json({error:"REASSESSMENT_QUEUE_READ_FAILED"},{status:500});return NextResponse.json({items:data},{headers:{"Cache-Control":"no-store"}});}
