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

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === "string" && item.trim().length > 0);
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const expectedOrigin = process.env.CONTROL_CENTER_ORIGIN;
  if (!expectedOrigin || request.headers.get("origin") !== expectedOrigin) {
    return NextResponse.json({ error: "ORIGIN_REJECTED" }, { status: 403 });
  }

  const auth = await ownerClient();
  if (!auth) return NextResponse.json({ error: "NOT_AUTHORIZED" }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }

  const { id } = await context.params;
  const rationale = typeof body.change_rationale === "string" ? body.change_rationale.trim() : "";
  if (!id || !rationale) return NextResponse.json({ error: "CHANGE_RATIONALE_REQUIRED" }, { status: 400 });

  const { data: current, error: readError } = await auth.supabase
    .from("evidence_objects")
    .select("id,object_type,status,label,statement,aliases,assessment,source_refs,evidence_refs,updated_at")
    .eq("id", id).single();
  if (readError || !current) return NextResponse.json({ error: "EVIDENCE_NOT_FOUND" }, { status: 404 });

  if (typeof body.expected_updated_at === "string" && body.expected_updated_at !== current.updated_at) {
    return NextResponse.json({ error: "STALE_EVIDENCE_VERSION", current_updated_at: current.updated_at }, { status: 409 });
  }

  const patch: Record<string, unknown> = { change_rationale: rationale };
  if (body.status !== undefined) {
    const nextStatus = String(body.status);
    if (!statusByType[current.object_type]?.includes(nextStatus)) {
      return NextResponse.json({ error: "INVALID_STATUS_FOR_OBJECT_TYPE" }, { status: 400 });
    }
    patch.status = nextStatus;
  }
  if (body.label !== undefined) {
    if (typeof body.label !== "string" || !body.label.trim()) return NextResponse.json({ error: "INVALID_LABEL" }, { status: 400 });
    patch.label = body.label.trim();
  }
  if (body.statement !== undefined) {
    if (typeof body.statement !== "string") return NextResponse.json({ error: "INVALID_STATEMENT" }, { status: 400 });
    patch.statement = body.statement.trim();
  }

  for (const key of ["add_source_refs", "add_evidence_refs"] as const) {
    const additions = body[key];
    if (additions !== undefined && !isStringArray(additions)) {
      return NextResponse.json({ error: "INVALID_REFERENCE_LIST", field: key }, { status: 400 });
    }
    if (isStringArray(additions)) {
      const column = key === "add_source_refs" ? "source_refs" : "evidence_refs";
      const merged = [...new Set([...(current[column] ?? []), ...additions.map(value => value.trim())])];
      patch[column] = merged;
    }
  }

  if (body.add_aliases !== undefined) {
    if (!isStringArray(body.add_aliases)) return NextResponse.json({ error: "INVALID_ALIAS_LIST" }, { status: 400 });
    patch.aliases = [...new Set([...(current.aliases ?? []), ...body.add_aliases.map(value => value.trim())])];
  }

  if (body.assessment_patch !== undefined || body.raw_rating !== undefined) {
    const existingAssessment = current.assessment && typeof current.assessment === "object" ? current.assessment as Record<string, unknown> : {};
    const incomingAssessment = body.assessment_patch;
    if (incomingAssessment !== undefined && (!incomingAssessment || typeof incomingAssessment !== "object" || Array.isArray(incomingAssessment))) {
      return NextResponse.json({ error: "INVALID_ASSESSMENT_PATCH" }, { status: 400 });
    }
    const assessmentPatch = (incomingAssessment ?? {}) as Record<string, unknown>;
    const allowedDimensions: Record<string, string[]> = {
      source_assessment: ["NOT_APPLICABLE","UNASSESSED","LOW","MODERATE","HIGH","AUTHORITATIVE"],
      extraction_assessment: ["NOT_APPLICABLE","UNASSESSED","LOW","MODERATE","HIGH","VERIFIED"],
      identity_assessment: ["NOT_APPLICABLE","UNASSESSED","POSSIBLE","PROBABLE","STRONGLY_SUPPORTED","CONFIRMED","CONTESTED"],
      relationship_assessment: ["NOT_APPLICABLE","UNASSESSED","POSSIBLE","PROBABLE","STRONGLY_SUPPORTED","CONFIRMED","CONTESTED"],
      claim_assessment: ["NOT_APPLICABLE","UNASSESSED","POSSIBLE","PROBABLE","STRONGLY_SUPPORTED","CONFIRMED","CONTESTED"]
    };
    for (const [key, value] of Object.entries(assessmentPatch)) {
      if (!allowedDimensions[key] || typeof value !== "string" || !allowedDimensions[key].includes(value)) {
        return NextResponse.json({ error: "INVALID_ASSESSMENT_DIMENSION", field: key }, { status: 422 });
      }
    }

    const nextAssessment = { ...existingAssessment, ...assessmentPatch };
    if (body.raw_rating !== undefined) {
      const rating = body.raw_rating as Record<string, unknown>;
      if (!rating || typeof rating !== "object" || Array.isArray(rating) ||
          typeof rating.value !== "number" || typeof rating.scale_max !== "number" ||
          rating.scale_max <= 0 || rating.value < 0 || rating.value > rating.scale_max ||
          typeof rating.source_text !== "string" || !rating.source_text.trim()) {
        return NextResponse.json({ error: "INVALID_RAW_RATING" }, { status: 400 });
      }
      const priorRatings = [
        ...(Array.isArray(nextAssessment.raw_ratings) ? nextAssessment.raw_ratings : []),
        ...(nextAssessment.raw_rating && typeof nextAssessment.raw_rating === "object" ? [nextAssessment.raw_rating] : [])
      ];
      nextAssessment.raw_ratings = [...priorRatings, {
        value: rating.value,
        scale_max: rating.scale_max,
        source_text: rating.source_text.trim(),
        source_ref: typeof rating.source_ref === "string" && rating.source_ref.trim() ? rating.source_ref.trim() : null,
        calibration_status: "UNVALIDATED",
        recorded_at: new Date().toISOString()
      }];
      delete nextAssessment.raw_rating;
    }
    patch.assessment = nextAssessment;
  }

  const { data, error } = await auth.supabase.from("evidence_objects")
    .update(patch)
    .eq("id", id)
    .eq("owner_id", auth.user.id)
    .eq("updated_at", current.updated_at)
    .select("id,object_type,status,label,statement,aliases,assessment,source_refs,evidence_refs,updated_at")
    .single();

  if (error || !data) return NextResponse.json({ error: "STALE_EVIDENCE_VERSION" }, { status: 409 });
  return NextResponse.json({ record: data }, { headers: { "Cache-Control": "no-store" } });
}
