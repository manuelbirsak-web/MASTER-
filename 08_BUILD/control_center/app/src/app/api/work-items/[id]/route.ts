import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const statuses = ["OPEN","TRIAGED","IN_PROGRESS","BLOCKED","READY_FOR_REVIEW","VERIFIED","CLOSED","REOPENED","WONT_FIX_WITH_REASON"];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const expectedOrigin = process.env.CONTROL_CENTER_ORIGIN;
  if (!expectedOrigin || request.headers.get("origin") !== expectedOrigin) return NextResponse.json({ error: "ORIGIN_REJECTED" }, { status: 403 });

  const ownerId = process.env.CONTROL_CENTER_OWNER_USER_ID;
  if (!ownerId) return NextResponse.json({ error: "OWNER_NOT_CONFIGURED" }, { status: 503 });
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || user.id !== ownerId) return NextResponse.json({ error: "NOT_AUTHORIZED" }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }
  const status = body.status;
  const rationale = typeof body.rationale === "string" ? body.rationale.trim() : "";
  if (!statuses.includes(String(status)) || !rationale) return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });

  const { id } = await context.params;
  const { data: existing, error: readError } = await supabase.from("work_items").select("id,status,completion_evidence,closure_reason,payload").eq("id", id).single();
  if (readError || !existing) return NextResponse.json({ error: "WORK_ITEM_NOT_FOUND" }, { status: 404 });

  const completionEvidence = Array.isArray(body.completion_evidence) ? body.completion_evidence : existing.completion_evidence;
  const closureReason = typeof body.closure_reason === "string" ? body.closure_reason.trim() : existing.closure_reason;
  if (["VERIFIED","CLOSED"].includes(String(status)) && (!Array.isArray(completionEvidence) || completionEvidence.length === 0)) {
    return NextResponse.json({ error: "COMPLETION_EVIDENCE_REQUIRED" }, { status: 422 });
  }
  if (status === "WONT_FIX_WITH_REASON" && !closureReason) return NextResponse.json({ error: "CLOSURE_REASON_REQUIRED" }, { status: 422 });

  const payload = { ...(existing.payload ?? {}), change_rationale: rationale };
  const { data, error } = await supabase.from("work_items").update({
    status, payload, completion_evidence: completionEvidence, closure_reason: closureReason, updated_at: new Date().toISOString()
  }).eq("id", id).select("id,status,completion_evidence,closure_reason,updated_at").single();
  if (error) return NextResponse.json({ error: "WORK_ITEM_UPDATE_FAILED" }, { status: 500 });
  return NextResponse.json({ item: data }, { headers: { "Cache-Control": "no-store" } });
}
