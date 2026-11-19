import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const ownerId = process.env.CONTROL_CENTER_OWNER_USER_ID;
  if (!ownerId) return NextResponse.json({ error: "OWNER_NOT_CONFIGURED" }, { status: 503 });
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || user.id !== ownerId) return NextResponse.json({ error: "NOT_AUTHORIZED" }, { status: 401 });
  const { data, error } = await supabase.from("audit_events")
    .select("id,entity_type,entity_id,action,before_state,after_state,rationale,created_at")
    .order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: "AUDIT_READ_FAILED" }, { status: 500 });
  return NextResponse.json({ events: data }, { headers: { "Cache-Control": "no-store" } });
}
