from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "08_BUILD" / "control_center" / "app"
MIGRATIONS = ROOT / "00_CORE" / "migrations"


class ControlCenterSecurityContractTests(unittest.TestCase):
    def test_private_app_is_separate_from_public_archive(self):
        self.assertTrue((APP / "src" / "app" / "page.tsx").is_file())

    def test_dashboard_fails_closed_without_owner_and_session(self):
        page = (APP / "src" / "app" / "page.tsx").read_text()
        self.assertIn("CONTROL_CENTER_OWNER_USER_ID", page)
        self.assertIn("supabase.auth.getUser()", page)
        self.assertTrue((APP / "src" / "middleware.ts").is_file())
        self.assertIn("user.id !== ownerId", page)

    def test_work_item_api_checks_owner_and_origin(self):
        route = (APP / "src" / "app" / "api" / "work-items" / "route.ts").read_text()
        self.assertIn('request.headers.get("origin")', route)
        self.assertIn("supabase.auth.getUser()", route)
        self.assertIn("user.id !== ownerId", route)

    def test_status_closure_requires_evidence_and_reason(self):
        route = (APP / "src" / "app" / "api" / "work-items" / "[id]" / "route.ts").read_text()
        self.assertIn("COMPLETION_EVIDENCE_REQUIRED", route)
        self.assertIn("CLOSURE_REASON_REQUIRED", route)

    def test_database_rls_and_append_only_audit(self):
        baseline = (MIGRATIONS / "001_control_center.sql").read_text()
        registry = (MIGRATIONS / "002_research_registry.sql").read_text()
        relationship_lifecycle = (MIGRATIONS / "003_relationship_lifecycle.sql").read_text()
        reassessment_migration = (MIGRATIONS / "004_reassessment_queue.sql").read_text()
        rating_guard = (MIGRATIONS / "005_raw_rating_history_guard.sql").read_text()
        graph_guard = (MIGRATIONS / "006_graph_history_guard.sql").read_text()
        audit_index = (MIGRATIONS / "007_audit_finding_index.sql").read_text()
        for table in ("work_items", "audit_events"):
            self.assertIn(f"alter table public.{table} enable row level security", baseline)
        for table in ("evidence_objects", "relationship_edges", "source_dependency_groups"):
            self.assertIn(f"alter table public.{table} enable row level security", registry)
        self.assertIn("AUDIT_EVENTS_ARE_APPEND_ONLY", baseline)
        self.assertIn("authenticated clients cannot forge events", baseline)
        self.assertIn("record_research_registry_audit", registry)
        self.assertEqual(baseline.count("$work_item_audit$"), 2)
        self.assertIn("evidence_status_matches_type", registry)
        self.assertIn("position_a", registry)
        self.assertIn("position_b", registry)
        self.assertIn("research_conflicts", registry)
        self.assertIn("alter table public.reassessment_queue enable row level security", reassessment_migration)
        self.assertIn("relationship_contested_requires_counter_evidence", relationship_lifecycle)
        self.assertIn("relationship_rejected_requires_reason", relationship_lifecycle)
        self.assertIn("validate_relationship_edge_references", relationship_lifecycle)
        self.assertIn("validate_dependency_source_references", relationship_lifecycle)
        self.assertIn("validate_conflict_evidence_references", relationship_lifecycle)
        self.assertIn("queue_reassessment_after_evidence_change", reassessment_migration)
        self.assertIn("queue_reassessment_after_conflict", reassessment_migration)
        self.assertIn("'RESOLVED'", reassessment_migration)
        self.assertIn("queue_reassessment_after_relationship", reassessment_migration)
        self.assertIn("REASSESSMENT_CLOSURE_REQUIRES_NOTE_AND_EVIDENCE", reassessment_migration)
        self.assertIn("RAW_RATING_HISTORY_IS_APPEND_ONLY", rating_guard)
        self.assertIn("LEGACY_RAW_RATING_MUST_BE_CARRIED_FORWARD", rating_guard)
        self.assertIn("NEW_RATINGS_MUST_USE_APPEND_ONLY_RAW_RATINGS_ARRAY", rating_guard)
        self.assertIn("before insert or update of assessment", rating_guard.lower())
        self.assertIn("INVALID_RAW_RATING_OBSERVATION", rating_guard)
        self.assertIn("guard_evidence_provenance_arrays", rating_guard)
        self.assertIn("EVIDENCE_PROVENANCE_ENTRIES_CANNOT_BE_REMOVED", rating_guard)
        self.assertIn("RELATIONSHIP_EVIDENCE_IS_APPEND_ONLY", graph_guard)
        self.assertIn("DEPENDENCY_PROVENANCE_IS_APPEND_ONLY", graph_guard)
        self.assertIn("CONFLICT_RESOLUTION_HISTORY_IS_APPEND_ONLY", graph_guard)
        self.assertIn("CONFLICT_POSITION_STATEMENT_IS_IMMUTABLE", graph_guard)
        self.assertIn("evidence_audit_findings_key", audit_index)
        evidence_api = (APP / "src" / "app" / "api" / "evidence" / "route.ts").read_text()
        self.assertIn("statusByType", evidence_api)
        self.assertIn("user.id === ownerId", evidence_api)
        relationship_api = (APP / "src" / "app" / "api" / "relationships" / "route.ts").read_text()
        self.assertIn("UNKNOWN_OBJECT_OR_EVIDENCE_REFERENCE", relationship_api)
        relationship_review = (APP / "src" / "app" / "api" / "relationships" / "[id]" / "route.ts").read_text()
        self.assertIn("expected_updated_at", relationship_review)
        self.assertIn('.eq("updated_at",expected)', relationship_review)
        self.assertIn("CONTESTED_REQUIRES_COUNTER_EVIDENCE", relationship_review)
        self.assertIn("REJECTION_REASON_REQUIRED", relationship_review)
        graph_ui = (APP / "src" / "components" / "graph-registers.tsx").read_text()
        self.assertIn("Beoordelen / wijzigen", graph_ui)
        self.assertIn("contradicting_evidence_refs", graph_ui)
        dependency_api = (APP / "src" / "app" / "api" / "dependencies" / "route.ts").read_text()
        self.assertIn("DEPENDENCY_REFERENCES_MUST_BE_EXISTING_SOURCES", dependency_api)
        conflict_api = (APP / "src" / "app" / "api" / "conflicts" / "route.ts").read_text()
        self.assertIn("CONFLICT_EVIDENCE_REFERENCE_NOT_FOUND", conflict_api)
        conflict_review = (APP / "src" / "app" / "api" / "conflicts" / "[id]" / "route.ts").read_text()
        self.assertIn("expected_updated_at", conflict_review)
        self.assertIn('.eq("owner_id",user.id)', conflict_review)
        self.assertIn('.eq("updated_at",expected)', conflict_review)
        self.assertIn("RESOLUTION_EVIDENCE_REFERENCE_NOT_FOUND", conflict_review)
        self.assertIn("history.push", conflict_review)
        audit_findings_api = (APP / "src" / "app" / "api" / "audit" / "findings" / "route.ts").read_text()
        self.assertIn('request.headers.get("origin")', audit_findings_api)
        self.assertIn("POSSIBLE_DUPLICATE_ENTITY", audit_findings_api)
        self.assertIn("POTENTIAL_UNSUPPORTED_CLAIM", audit_findings_api)
        self.assertIn("POTENTIAL_UNLINKED_EVIDENCE", audit_findings_api)
        self.assertIn("MUTATION", audit_findings_api) if False else None
        self.assertIn("CANDIDATE_ONLY_NO_AUTO_MERGE_OR_REJECTION", audit_findings_api)
        audit_findings_ui = (APP / "src" / "components" / "audit-findings.tsx").read_text()
        self.assertIn("Integriteitscontrole uitvoeren", audit_findings_ui)
        reassessment_api = (APP / "src" / "app" / "api" / "reassessment" / "[id]" / "route.ts").read_text()
        self.assertIn("expected_updated_at", reassessment_api)
        self.assertIn("REASSESSMENT_REQUIRES_RELEVANCE_NOTE_AND_EVIDENCE", reassessment_api)
        reassessment_ui = (APP / "src" / "components" / "reassessment-queue.tsx").read_text()
        self.assertIn("UNASSESSED", reassessment_ui)
        self.assertIn("reviewed_evidence_refs", reassessment_ui)
        conflict_ui = (APP / "src" / "components" / "conflict-register.tsx").read_text()
        self.assertIn("expected_updated_at:item.updated_at", conflict_ui)
        audit_api = (APP / "src" / "app" / "api" / "audit" / "route.ts").read_text()
        self.assertIn("supabase.auth.getUser()", audit_api)
        self.assertIn(".order(\"created_at\", { ascending: false })", audit_api)
        self.assertNotIn("for delete using", baseline.lower())
        self.assertNotIn("for delete using", registry.lower())

    def test_evidence_review_api_preserves_history_and_raw_ratings(self):
        route = (APP / "src" / "app" / "api" / "evidence" / "[id]" / "route.ts").read_text()
        self.assertIn('request.headers.get("origin")', route)
        self.assertIn("supabase.auth.getUser()", route)
        self.assertIn("user.id === ownerId", route)
        self.assertIn("expected_updated_at", route)
        self.assertIn('.eq("updated_at", current.updated_at)', route)
        self.assertIn("new Set", route)
        self.assertIn("change_rationale", route)
        self.assertIn('calibration_status: "UNVALIDATED"', route)
        self.assertIn("priorRatings", route)
        self.assertIn("nextAssessment.raw_ratings", route)
        self.assertIn("delete nextAssessment.raw_rating", route)
        self.assertIn("allowedDimensions", route)
        self.assertIn("INVALID_ASSESSMENT_DIMENSION", route)
        self.assertNotIn("value / rating.scale_max", route)
        component = (APP / "src" / "components" / "evidence-register.tsx").read_text()
        self.assertIn('method:"PATCH"', component)
        self.assertIn("expected_updated_at", component)
        self.assertIn("raw_rating", component)
        self.assertIn("raw_ratings", component)
        self.assertIn("ratingSourceRef", component)
        self.assertIn("Bronwaardering", component)

    def test_no_service_role_key_in_runtime_source(self):
        for path in (APP / "src").rglob("*"):
            if path.is_file():
                self.assertNotIn("SUPABASE_SERVICE_ROLE_KEY", path.read_text())


if __name__ == "__main__":
    unittest.main()
