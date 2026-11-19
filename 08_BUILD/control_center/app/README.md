# MASTER Private Control Center — application scaffold

This is a separate application. It is not part of the public GitHub Pages build.

## Security model
- Supabase Auth establishes the server-side user session.
- The app requires the authenticated user ID to equal CONTROL_CENTER_OWNER_USER_ID.
- Database row-level security independently enforces owner-only access.
- No private records are rendered when configuration, authentication, or owner verification is missing.
- The service-role key is reserved for controlled server-side administration and is not used by this app's request path.
- Never put secrets or real family research data in Git.

## Required private deployment configuration
Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and CONTROL_CENTER_OWNER_USER_ID in the hosting provider's encrypted environment. Configure the Supabase project, apply `00_CORE/migrations/001_control_center.sql` followed by `00_CORE/migrations/002_research_registry.sql`, enable email authentication with the owner's account, and verify the resulting Auth user UUID matches CONTROL_CENTER_OWNER_USER_ID.

The dashboard currently includes an owner-only development backlog, evidence/object register and audit-history view. Relationship/dependency management, conflict resolution, bulk archive import and public projection are not yet implemented. Do not deploy until HTTPS, private environment variables, Supabase email verification, owner identity, database RLS, backups and recovery have been tested. The app intentionally displays a blocked setup state otherwise.

## Local development
Copy .env.example to .env.local and populate it only with a dedicated non-production Supabase project. Run npm install, npm run dev, then npm run build. Do not use production records for development.

## Data contract
Work item lifecycle and evidence references align with the candidate schemas in MASTER PR #19. This scaffold does not mark PR #19 canonical and does not import private research data.
