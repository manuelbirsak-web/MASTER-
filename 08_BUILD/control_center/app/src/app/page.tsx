import { createClient } from "@/lib/supabase/server";
import WorkItems from "@/components/work-items";
import EvidenceRegister from "@/components/evidence-register";
import AuditHistory from "@/components/audit-history";
import GraphRegisters from "@/components/graph-registers";
import ConflictRegister from "@/components/conflict-register";
import ReassessmentQueue from "@/components/reassessment-queue";
import AuditFindings from "@/components/audit-findings";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Home() {
  const ownerId = process.env.CONTROL_CENTER_OWNER_USER_ID;
  if (!ownerId) return <main style={{ maxWidth: 760, margin: "10vh auto", padding: 24 }}><h1>Control Center geblokkeerd</h1><p>Owner identity is not configured. No private data is available.</p><p>Status: BLOCKED — configure the private deployment and owner identity first.</p></main>;

  let supabase;
  try { supabase = await createClient(); }
  catch { return <main style={{ maxWidth: 760, margin: "10vh auto", padding: 24 }}><h1>Control Center geblokkeerd</h1><p>Authentication backend is not configured. No private data is available.</p></main>; }

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return <main style={{ maxWidth: 760, margin: "10vh auto", padding: 24 }}><h1>MASTER Control Center</h1><p>Geen actieve, geverifieerde sessie. Meld je aan via de beveiligde deployment.</p><p>Status: AUTHENTICATION_REQUIRED</p><p><a href="/login" style={{ color: "#8fb7d9" }}>Eigenaar aanmelden</a></p></main>;
  if (user.id !== ownerId) return <main style={{ maxWidth: 760, margin: "10vh auto", padding: 24 }}><h1>Toegang geweigerd</h1><p>Deze omgeving is uitsluitend toegankelijk voor de aangewezen eigenaar.</p></main>;

  const { count: openCount, error: countError } = await supabase.from("work_items").select("*", { count: "exact", head: true }).not("status", "in", '("CLOSED","WONT_FIX_WITH_REASON")');
  return <main style={{ maxWidth: 1100, margin: "5vh auto", padding: 24 }}>
    <p style={{ color: "#8fb7d9", letterSpacing: 2 }}>MASTER · PRIVATE OPERATOR WORKSPACE</p>
    <h1>Research Control Center</h1>
    <p>Privé beheeromgeving voor ontwikkeling, bronnen, bewijs, identiteiten, relaties en kwaliteitsbewaking.</p>
    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16, marginTop: 32 }}>
      <article style={{ background: "#1c2633", borderRadius: 12, padding: 20 }}><h2>Open werkitems</h2><strong style={{ fontSize: 32 }}>{countError ? "—" : openCount ?? 0}</strong><p>Actuele telling uit de beveiligde database.</p></article>
      <article style={{ background: "#1c2633", borderRadius: 12, padding: 20 }}><h2>Bronnen & bewijs</h2><p>Bronreview, bronwaarderingen, herkomst en bewijsreferenties.</p></article>
      <article style={{ background: "#1c2633", borderRadius: 12, padding: 20 }}><h2>Identiteiten & relaties</h2><p>Entiteiten, naamvarianten, relaties, tegenbewijs en bronafhankelijkheden.</p></article>
      <article style={{ background: "#1c2633", borderRadius: 12, padding: 20 }}><h2>Conflicten & kwaliteit</h2><p>Conflictresoluties, automatische herbeoordeling en audittrail.</p></article>
    </section>
    <WorkItems />
    <EvidenceRegister />
    <GraphRegisters />
    <ConflictRegister />
    <ReassessmentQueue />
    <AuditFindings />
    <AuditHistory />
    <p style={{ marginTop: 32, color: "#f0c674" }}>Status: PRIVATE SCAFFOLD — geen productie-release. Zie implementatieplan voor resterende gates.</p>
  </main>;
}
