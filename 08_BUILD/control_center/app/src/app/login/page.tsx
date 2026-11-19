import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function sendSignInLink(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const allowedEmail = process.env.CONTROL_CENTER_OWNER_EMAIL?.trim().toLowerCase();
  if (!email || !allowedEmail || email !== allowedEmail) redirect("/login?error=not-authorized");
  const supabase = await createClient();
  const origin = process.env.CONTROL_CENTER_ORIGIN;
  if (!origin) redirect("/login?error=configuration");
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: origin + "/auth/callback", shouldCreateUser: false }
  });
  if (error) redirect("/login?error=send-failed");
  redirect("/login?sent=1");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const params = await searchParams;
  return <main style={{ maxWidth: 520, margin: "12vh auto", padding: 24 }}>
    <p style={{ color: "#8fb7d9", letterSpacing: 2 }}>MASTER · PRIVATE</p>
    <h1>Eigenaar aanmelden</h1>
    <p>Er wordt uitsluitend een aanmeldlink verstuurd naar het vooraf geconfigureerde eigenaar-mailadres.</p>
    {params.sent && <p>Controleer de mailbox van het geconfigureerde eigenaar-account.</p>}
    {params.error && <p role="alert">Aanmelden geblokkeerd: controleer eigenaar, origin en e-mailconfiguratie.</p>}
    <form action={sendSignInLink}>
      <label htmlFor="email">Eigenaar e-mailadres</label>
      <input id="email" name="email" type="email" required autoComplete="email" style={{ display: "block", width: "100%", padding: 12, margin: "8px 0 16px", boxSizing: "border-box" }} />
      <button type="submit" style={{ padding: "12px 18px" }}>Verstuur beveiligde aanmeldlink</button>
    </form>
  </main>;
}
