import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const types = ["DEVELOPMENT","SOURCE_REVIEW","EVIDENCE_REVIEW","IDENTITY_REVIEW","RELATIONSHIP_REVIEW","CONFLICT","FALSE_POSITIVE_AUDIT","FALSE_NEGATIVE_AUDIT","RELATIONSHIP_COMPLETENESS_AUDIT","VALIDATION","CRITIC_FINDING","GUARDIAN_FINDING","DEPLOYMENT","SECURITY"];
const statuses = ["OPEN","TRIAGED","IN_PROGRESS","BLOCKED","READY_FOR_REVIEW","VERIFIED","CLOSED","REOPENED","WONT_FIX_WITH_REASON"];
const priorities = ["CRITICAL","HIGH","MEDIUM","LOW"];

async function authorized() {
  const ownerId = process.env.CONTROL_CENTER_OWNER_USER_ID;
  if (!ownerId) return { error: "OWNER_NOT_CONFIGURED" as const };
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.id !== ownerId) return { error: "NOT_AUTHORIZED" as const };
  return { supabase, user };
}

function validOrigin(request: Request) {
  const expected = process.env.CONTROL_CENTER_ORIGIN;
  return !!expected && request.headers.get("origin") === expected;
}

export async function GET() {
  const auth = await authorized();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: 401 });
  const { data, error } = await auth.supabase.from("work_items")
    .select("id,item_type,title,description,status,priority,payload,completion_evidence,closure_reason,created_at,updated_at")
    .order("updated_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: "DATA_READ_FAILED" }, { status: 500 });
  return NextResponse.json({ items: data }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!validOrigin(request)) return NextResponse.json({ error: "ORIGIN_REJECTED" }, { status: 403 });
  const auth = await authorized();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const rationale = typeof body.rationale === "string" ? body.rationale.trim() : "";
  const itemType = body.item_type;
  const priority = body.priority ?? "MEDIUM";
  if (!title || !description || !rationale || !types.includes(String(itemType)) || !priorities.includes(String(priority))) {
    return NextResponse.json({ error: "INVALID_WORK_ITEM" }, { status: 400 });
  }

  const id = "WI-" + crypto.randomUUID().toUpperCase();
  const { data, error } = await auth.supabase.from("work_items").insert({
    id, owner_id: auth.user.id, item_type: itemType, title, description,
    status: "OPEN", priority,
    payload: { change_rationale: rationale, source_refs: Array.isArray(body.source_refs) ? body.source_refs : [], affected_object_ids: Array.isArray(body.affected_object_ids) ? body.affected_object_ids : [] }
  }).select("id,item_type,title,description,status,priority,payload,created_at,updated_at").single();
  if (error) return NextResponse.json({ error: "WORK_ITEM_CREATE_FAILED" }, { status: 500 });
  return NextResponse.json({ item: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
