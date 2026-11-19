import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const statusByType: Record<string, string[]> = {
  SOURCE: ["UNASSESSED","EXTRACTED","VERIFIED","CONFIRMED","INFERRED","UNCERTAIN","CONFLICTING","REJECTED_WITH_REASON","SUPERSEDED"],
  DOCUMENT: ["UNASSESSED","EXTRACTED","VERIFIED","CONFIRMED","INFERRED","UNCERTAIN","CONFLICTING","REJECTED_WITH_REASON","SUPERSEDED"],
  DOCUMENT_VERSION: ["UNASSESSED","EXTRACTED","VERIFIED","CONFIRMED","INFERRED","UNCERTAIN","CONFLICTING","REJECTED_WITH_REASON","SUPERSEDED"],
  EXCERPT: ["UNASSESSED","EXTRACTED","VERIFIED","CONFIRMED","INFERRED","UNCERTAIN","CONFLICTING","REJECTED_WITH_REASON","SUPERSEDED"],
  CLAIM: ["DRAFT","SUPPORTED","STRONGLY_SUPPORTED","PROBABLE","POSSIBLE","CONTESTED","UNRESOLVED","REJECTED","APPROVED_FOR_PUBLICATION","SUPERSEDED"],
  HYPOTHESIS: ["DRAFT","SUPPORTED","STRONGLY_SUPPORTED","PROBABLE","POSSIBLE","CONTESTED","UNRESOLVED","REJECTED","APPROVED_FOR_PUBLICATION","SUPERSEDED"],
  PERSON: ["CANDIDATE","IDENTIFIED","CONFIRMED","CONTESTED","SUPERSEDED"],
  ORGANIZATION: ["CANDIDATE","IDENTIFIED","CONFIRMED","CONTESTED","SUPERSEDED"],
  PLACE: ["CANDIDATE","IDENTIFIED","CONFIRMED","CONTESTED","SUPERSEDED"],
  EVENT: ["CANDIDATE","IDENTIFIED","CONFIRMED","CONTESTED","SUPERSEDED"],
  RELATIONSHIP: ["CANDIDATE","SUPPORTED","STRONGLY_SUPPORTED","CONFIRMED","CONTESTED","REJECTED_WITH_REASON","SUPERSEDED"],
  RESOLUTION: ["DRAFT","OPEN","RESOLVED","BLOCKED","SUPERSEDED"],
  AUDIT_FINDING: ["OPEN","TRIAGED","IN_PROGRESS","BLOCKED","VERIFIED","CLOSED","SUPERSEDED"]
};

async function ownerClient() {
  const ownerId = process.env.CONTROL_CENTER_OWNER_USER_ID;
  if (!ownerId) return null;
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return !error && user && user.id === ownerId ? { supabase, user } : null;
}

export async function GET() {
  const auth = await ownerClient();
  if (!auth) return NextResponse.json({ error: "NOT_AUTHORIZED" }, { status: 401 });
  const { data, error } = await auth.supabase.from("evidence_objects")
    .select("id,object_type,status,label,statement,aliases,assessment,source_refs,evidence_refs,created_at,updated_at")
    .order("updated_at", { ascending: false }).limit(1000);
  if (error) return NextResponse.json({ error: "EVIDENCE_READ_FAILED" }, { status: 500 });
  return NextResponse.json({ records: data }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const expectedOrigin = process.env.CONTROL_CENTER_ORIGIN;
  if (!expectedOrigin || request.headers.get("origin") !== expectedOrigin) return NextResponse.json({ error: "ORIGIN_REJECTED" }, { status: 403 });
  const auth = await ownerClient();
  if (!auth) return NextResponse.json({ error: "NOT_AUTHORIZED" }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }
  const objectType = String(body.object_type ?? "");
  const status = String(body.status ?? "UNASSESSED");
  const label = typeof body.label === "string" ? body.label.trim() : "";
  const rationale = typeof body.rationale === "string" ? body.rationale.trim() : "";
  if (!statusByType[objectType] || !statusByType[objectType].includes(status) || !label || !rationale) {
    return NextResponse.json({ error: "INVALID_EVIDENCE_OBJECT" }, { status: 400 });
  }
  const id = "EV-" + crypto.randomUUID().toUpperCase();
  const { data, error } = await auth.supabase.from("evidence_objects").insert({
    id, owner_id: auth.user.id, object_type: objectType, status, label,
    statement: typeof body.statement === "string" ? body.statement.trim() : null,
    aliases: Array.isArray(body.aliases) ? body.aliases : [],
    assessment: body.assessment && typeof body.assessment === "object" ? body.assessment : {},
    source_refs: Array.isArray(body.source_refs) ? body.source_refs : [],
    evidence_refs: Array.isArray(body.evidence_refs) ? body.evidence_refs : [],
    payload: body.payload && typeof body.payload === "object" ? body.payload : {},
    change_rationale: rationale
  }).select("id,object_type,status,label,statement,created_at").single();
  if (error) return NextResponse.json({ error: "EVIDENCE_CREATE_FAILED" }, { status: 500 });
  return NextResponse.json({ record: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
