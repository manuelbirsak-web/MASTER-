import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const origin = process.env.CONTROL_CENTER_ORIGIN;
  if (!origin || !code) return NextResponse.redirect(new URL("/login?error=callback", url.origin));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  const ownerId = process.env.CONTROL_CENTER_OWNER_USER_ID;
  if (error || !data.user || !ownerId || data.user.id !== ownerId) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=not-authorized", origin));
  }
  return NextResponse.redirect(new URL("/", origin));
}
