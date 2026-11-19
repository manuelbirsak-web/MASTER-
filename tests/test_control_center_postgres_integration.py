from pathlib import Path
import os
import psycopg

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "00_CORE" / "migrations"
OWNER = "11111111-1111-4111-8111-111111111111"
OTHER = "22222222-2222-4222-8222-222222222222"


def expect_db_error(conn, sql, params=None):
    conn.execute("SAVEPOINT expected_failure")
    try:
        conn.execute(sql, params or ())
    except psycopg.Error:
        conn.execute("ROLLBACK TO SAVEPOINT expected_failure")
        conn.execute("RELEASE SAVEPOINT expected_failure")
        return
    conn.execute("ROLLBACK TO SAVEPOINT expected_failure")
    conn.execute("RELEASE SAVEPOINT expected_failure")
    raise AssertionError("Statement unexpectedly succeeded")


def main():
    conninfo = os.environ.get("DATABASE_URL")
    if not conninfo:
        raise RuntimeError("DATABASE_URL is required")
    with psycopg.connect(conninfo, autocommit=True) as conn:
        conn.execute("CREATE ROLE anon NOLOGIN")
        conn.execute("CREATE ROLE authenticated NOLOGIN")
        conn.execute("CREATE SCHEMA auth")
        conn.execute("CREATE TABLE auth.users (id uuid primary key)")
        conn.execute("""
            CREATE FUNCTION auth.uid() RETURNS uuid
            LANGUAGE sql STABLE
            AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$
        """)
        conn.execute("GRANT USAGE ON SCHEMA auth TO authenticated")
        conn.execute("GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated")
        conn.execute("INSERT INTO auth.users(id) VALUES (%s), (%s)", (OWNER, OTHER))
        for path in ("001_control_center.sql", "002_research_registry.sql", "003_relationship_lifecycle.sql", "004_reassessment_queue.sql", "005_raw_rating_history_guard.sql", "006_graph_history_guard.sql", "007_audit_finding_index.sql"):
            conn.execute((MIGRATIONS / path).read_text(), prepare=False)

    with psycopg.connect(conninfo) as conn:
        conn.execute("SET ROLE authenticated")
        conn.execute("SELECT set_config('request.jwt.claim.sub', %s, false)", (OWNER,))
        conn.execute("""
            INSERT INTO public.work_items
            (id, owner_id, item_type, title, description, status, priority, payload)
            VALUES ('WI-TEST', %s, 'DEVELOPMENT', 'Test item', 'Test description',
                    'OPEN', 'MEDIUM', '{"change_rationale":"integration test"}'::jsonb)
        """, (OWNER,))
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id, owner_id, object_type, status, label, change_rationale)
            VALUES ('EV-TEST', %s, 'SOURCE', 'UNASSESSED', 'Test source', 'integration test')
        """, (OWNER,))
        assert conn.execute("SELECT count(*) FROM public.audit_events").fetchone()[0] == 2
        assert conn.execute("SELECT count(*) FROM public.work_items").fetchone()[0] == 1
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id,owner_id,object_type,status,label,aliases,source_refs,evidence_refs,change_rationale)
            VALUES ('EV-PROVENANCE',%s,'SOURCE','UNASSESSED','Provenance',
                    '["Hubert Birsak"]'::jsonb,'["SRC-ORIGINAL"]'::jsonb,'["EXCERPT-1"]'::jsonb,
                    'integration test')
        """, (OWNER,))
        expect_db_error(conn, """
            UPDATE public.evidence_objects SET aliases='[]'::jsonb,change_rationale='Remove alias'
            WHERE id='EV-PROVENANCE'
        """)
        conn.execute("""
            UPDATE public.evidence_objects
            SET aliases='["Hubert Birsak","H. Birsak"]'::jsonb,
                source_refs='["SRC-ORIGINAL","SRC-REGISTER"]'::jsonb,
                evidence_refs='["EXCERPT-1","EXCERPT-2"]'::jsonb,
                change_rationale='Append provenance references'
            WHERE id='EV-PROVENANCE'
        """)
        assert conn.execute("SELECT jsonb_array_length(aliases),jsonb_array_length(source_refs),jsonb_array_length(evidence_refs) FROM public.evidence_objects WHERE id='EV-PROVENANCE'").fetchone() == (2,2,2)
        expect_db_error(conn, """
            UPDATE public.evidence_objects SET source_refs='["SRC-REGISTER"]'::jsonb,
                change_rationale='Replace source references' WHERE id='EV-PROVENANCE'
        """)
        expect_db_error(conn, """
            INSERT INTO public.evidence_objects
            (id,owner_id,object_type,status,label,assessment,change_rationale)
            VALUES ('EV-RATING-INVALID',%s,'SOURCE','UNASSESSED','Invalid rating',
                    '{"raw_ratings":[{"value":4,"scale_max":5,"source_text":"4/5"}]}'::jsonb,
                    'integration test')
        """, (OWNER,))
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id,owner_id,object_type,status,label,assessment,change_rationale)
            VALUES ('EV-RATINGS',%s,'SOURCE','UNASSESSED','Rating history',
                    '{"raw_ratings":[{"value":4,"scale_max":5,"source_text":"4/5","source_ref":"EV-TEST","calibration_status":"UNVALIDATED","recorded_at":"2026-11-19T12:00:00Z"}]}'::jsonb,
                    'integration test')
        """, (OWNER,))
        expect_db_error(conn, """
            UPDATE public.evidence_objects SET assessment=assessment || '{"raw_rating":{"value":2,"scale_max":5,"source_text":"Legacy write"}}'::jsonb,
                change_rationale='Attempt to create new legacy rating' WHERE id='EV-RATINGS'
        """)
        expect_db_error(conn, """
            UPDATE public.evidence_objects SET assessment='{"raw_ratings":[]}'::jsonb,
                change_rationale='Attempt to remove rating' WHERE id='EV-RATINGS'
        """)
        expect_db_error(conn, """
            UPDATE public.evidence_objects SET assessment='{"raw_ratings":[{"value":5,"scale_max":5,"source_text":"5/5","source_ref":"EV-TEST","calibration_status":"UNVALIDATED","recorded_at":"2026-11-19T12:00:00Z"}]}'::jsonb,
                change_rationale='Attempt to rewrite rating' WHERE id='EV-RATINGS'
        """)
        expect_db_error(conn, """
            UPDATE public.evidence_objects
            SET assessment=jsonb_set(assessment,'{raw_ratings}',(assessment->'raw_ratings') || '[{"value":2,"scale_max":5,"source_text":"Incomplete 2/5"}]'::jsonb),
                change_rationale='Attempt to append incomplete rating'
            WHERE id='EV-RATINGS'
        """)
        expect_db_error(conn, """
            UPDATE public.evidence_objects
            SET assessment=jsonb_set(assessment,'{raw_ratings}',(assessment->'raw_ratings') || '[{"value":2,"scale_max":5,"source_text":"Bad timestamp 2/5","calibration_status":"UNVALIDATED","recorded_at":"not-a-date"}]'::jsonb),
                change_rationale='Attempt to append rating with invalid timestamp'
            WHERE id='EV-RATINGS'
        """)
        conn.execute("""
            UPDATE public.evidence_objects SET assessment=jsonb_set(assessment,'{raw_ratings}',(assessment->'raw_ratings') || '[{"value":3,"scale_max":5,"source_text":"3/5","source_ref":"EV-TEST","calibration_status":"UNVALIDATED","recorded_at":"2026-11-19T12:05:00Z"}]'::jsonb),
                change_rationale='Append a second source rating' WHERE id='EV-RATINGS'
        """)
        assert conn.execute("SELECT jsonb_array_length(assessment->'raw_ratings') FROM public.evidence_objects WHERE id='EV-RATINGS'").fetchone()[0] == 2
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id,owner_id,object_type,status,label,assessment,change_rationale)
            VALUES ('EV-LEGACY',%s,'SOURCE','UNASSESSED','Legacy rating',
                    '{"raw_rating":{"value":3,"scale_max":5,"source_text":"Legacy 3/5"}}'::jsonb,
                    'integration test')
        """, (OWNER,))
        conn.execute("""
            UPDATE public.evidence_objects SET assessment='{"raw_ratings":[{"value":3,"scale_max":5,"source_text":"Legacy 3/5"},{"value":4,"scale_max":5,"source_text":"New 4/5","source_ref":"EV-TEST","calibration_status":"UNVALIDATED","recorded_at":"2026-11-19T12:10:00Z"}]}'::jsonb,
                change_rationale='Carry forward legacy rating and append new rating' WHERE id='EV-LEGACY'
        """)
        expect_db_error(conn, """
            UPDATE public.evidence_objects SET assessment='{"raw_ratings":[{"value":4,"scale_max":5,"source_text":"New 4/5","source_ref":"EV-TEST","calibration_status":"UNVALIDATED","recorded_at":"2026-11-19T12:10:00Z"}]}'::jsonb,
                change_rationale='Attempt to discard legacy rating' WHERE id='EV-LEGACY'
        """)
        assert conn.execute("SELECT count(*) FROM public.work_items WHERE owner_id = %s", (OTHER,)).fetchone()[0] == 0
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id, owner_id, object_type, status, label, change_rationale)
            VALUES ('CLAIM-TEST', %s, 'CLAIM', 'UNRESOLVED', 'Unresolved claim', 'integration test')
        """, (OWNER,))
        assert conn.execute("SELECT count(*) FROM public.reassessment_queue WHERE target_id='CLAIM-TEST' AND trigger_type='UNRESOLVED_ITEM_REGISTERED'").fetchone()[0] == 1
        queue_id = conn.execute("SELECT id FROM public.reassessment_queue WHERE target_id='CLAIM-TEST' AND trigger_type='UNRESOLVED_ITEM_REGISTERED'").fetchone()[0]
        expect_db_error(conn, """
            UPDATE public.reassessment_queue
            SET status='REASSESSED', relevance_status='RELEVANT', reviewer_note=NULL,
                reviewed_evidence_refs='[]'::jsonb, change_rationale='Invalid closure'
            WHERE id=%s
        """, (queue_id,))
        conn.execute("""
            UPDATE public.reassessment_queue
            SET status='REASSESSED', relevance_status='RELEVANT', reviewer_note='Compared against source scan',
                reviewed_evidence_refs='["EV-TEST"]'::jsonb, change_rationale='Reassessment completed with evidence'
            WHERE id=%s
        """, (queue_id,))
        assert conn.execute("SELECT status FROM public.reassessment_queue WHERE id=%s", (queue_id,)).fetchone()[0] == "REASSESSED"
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id, owner_id, object_type, status, label, change_rationale)
            VALUES ('EV-NEW', %s, 'SOURCE', 'UNASSESSED', 'New evidence', 'integration test')
        """, (OWNER,))
        assert conn.execute("SELECT count(*) FROM public.reassessment_queue WHERE target_id='CLAIM-TEST' AND trigger_type='EVIDENCE_ADDED'").fetchone()[0] == 1
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id, owner_id, object_type, status, label, change_rationale)
            VALUES ('PERSON-TEST', %s, 'PERSON', 'CANDIDATE', 'Test person', 'integration test')
        """, (OWNER,))
        conn.execute("""
            INSERT INTO public.relationship_edges
            (id,owner_id,edge_type,source_id,target_id,status,evidence_refs,rationale,change_rationale)
            VALUES ('RE-TEST',%s,'MENTIONS','EV-TEST','PERSON-TEST','CANDIDATE',
                    '["EV-TEST"]'::jsonb,'Source explicitly mentions the person','integration test')
        """, (OWNER,))
        expect_db_error(conn, """
            UPDATE public.relationship_edges SET status='CONTESTED' WHERE id='RE-TEST'
        """)
        conn.execute("""
            UPDATE public.relationship_edges
            SET status='CONTESTED', contradicting_evidence_refs='["EV-TEST"]'::jsonb,
                change_rationale='Counter-evidence recorded'
            WHERE id='RE-TEST'
        """)
        assert conn.execute("SELECT status FROM public.relationship_edges WHERE id='RE-TEST'").fetchone()[0] == "CONTESTED"
        assert conn.execute("SELECT count(*) FROM public.reassessment_queue WHERE trigger_type='RELATIONSHIP_CONTESTED' AND target_id='RE-TEST'").fetchone()[0] == 1
        expect_db_error(conn, """
            UPDATE public.relationship_edges SET source_id='PERSON-TEST',change_rationale='Rewrite endpoint'
            WHERE id='RE-TEST'
        """)
        expect_db_error(conn, """
            UPDATE public.relationship_edges SET evidence_refs='[]'::jsonb,change_rationale='Remove evidence'
            WHERE id='RE-TEST'
        """)
        conn.execute("""
            INSERT INTO public.source_dependency_groups
            (id,owner_id,dependency_type,member_source_ids,origin_source_ids,derivation_chain,independence_assessment,rationale,change_rationale)
            VALUES ('DG-TEST',%s,'TRANSCRIPTION','["EV-TEST","EV-NEW"]'::jsonb,'["EV-TEST"]'::jsonb,
                    '["EV-TEST","EV-NEW"]'::jsonb,'DEPENDENT','Transcript derives from scan','integration test')
        """, (OWNER,))
        expect_db_error(conn, """
            UPDATE public.source_dependency_groups SET member_source_ids='["EV-NEW"]'::jsonb,
                change_rationale='Remove original source' WHERE id='DG-TEST'
        """)

        expect_db_error(conn, """
            UPDATE public.audit_events SET rationale = 'tampered' WHERE entity_id = 'WI-TEST'
        """)
        conn.execute("""
            INSERT INTO public.research_conflicts
            (id,owner_id,conflict_statement,position_a,position_b,status,change_rationale)
            VALUES ('CF-TEST',%s,'Test conflict',
                    '{"statement":"Position A","evidence_refs":["EV-TEST"]}'::jsonb,
                    '{"statement":"Position B","evidence_refs":["EV-NEW"]}'::jsonb,'OPEN','integration test')
        """, (OWNER,))
        expect_db_error(conn, """
            UPDATE public.research_conflicts SET conflict_statement='Rewritten conflict',change_rationale='Rewrite conflict'
            WHERE id='CF-TEST'
        """)
        expect_db_error(conn, """
            UPDATE public.research_conflicts SET position_a='{"statement":"Position A","evidence_refs":[]}'::jsonb,
                change_rationale='Remove conflict evidence' WHERE id='CF-TEST'
        """)
        conn.execute("""
            UPDATE public.research_conflicts SET status='RESOLVED',
                resolution='{"conclusion":"Position A is supported","evidence_refs":["EV-TEST"],"recorded_at":"2026-11-19T12:20:00Z","history":[]}'::jsonb,
                change_rationale='Resolve with source evidence' WHERE id='CF-TEST'
        """)
        conn.execute("""
            UPDATE public.research_conflicts SET status='OPEN',
                change_rationale='Reopen for new evidence' WHERE id='CF-TEST'
        """)
        expect_db_error(conn, """
            UPDATE public.research_conflicts SET resolution=NULL,change_rationale='Erase prior resolution'
            WHERE id='CF-TEST'
        """)
        expect_db_error(conn, """
            UPDATE public.research_conflicts SET status='RESOLVED',
                resolution='{"conclusion":"New conclusion","evidence_refs":["EV-NEW"],"recorded_at":"2026-11-19T12:30:00Z","history":[]}'::jsonb,
                change_rationale='Drop old resolution history' WHERE id='CF-TEST'
        """)
        conn.execute("""
            UPDATE public.research_conflicts SET status='RESOLVED',
                resolution='{"conclusion":"New conclusion","evidence_refs":["EV-NEW"],"recorded_at":"2026-11-19T12:30:00Z","history":[{"conclusion":"Position A is supported","evidence_refs":["EV-TEST"],"recorded_at":"2026-11-19T12:20:00Z"}]}'::jsonb,
                change_rationale='Resolve with new evidence and retain prior resolution' WHERE id='CF-TEST'
        """)
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id, owner_id, object_type, status, label, change_rationale)
            VALUES ('EV-CONFLICT-NEW', %s, 'SOURCE', 'UNASSESSED', 'Conflict follow-up evidence', 'integration test')
        """, (OWNER,))
        assert conn.execute("SELECT count(*) FROM public.reassessment_queue WHERE trigger_type='EVIDENCE_ADDED' AND target_type='CONFLICT' AND target_id='CF-TEST'").fetchone()[0] == 1
        conn.execute("""
            INSERT INTO public.evidence_objects
            (id, owner_id, object_type, status, label, change_rationale)
            VALUES ('EV-REL-NEW', %s, 'SOURCE', 'UNASSESSED', 'Relationship follow-up evidence', 'integration test')
        """, (OWNER,))
        assert conn.execute("SELECT count(*) FROM public.reassessment_queue WHERE trigger_type='EVIDENCE_ADDED' AND trigger_id='EV-REL-NEW' AND target_type='RELATIONSHIP' AND target_id='RE-TEST'").fetchone()[0] == 1

        expect_db_error(conn, """
            INSERT INTO public.audit_events
            (owner_id,entity_type,entity_id,action,rationale,actor_user_id)
            VALUES (%s,'FORGED','FORGED','CREATED','forged event',%s)
        """, (OWNER, OWNER))
        expect_db_error(conn, """
            INSERT INTO public.work_items
            (id, owner_id, item_type, title, description, status, priority, payload)
            VALUES ('WI-OTHER', %s, 'DEVELOPMENT', 'Other item', 'Must be denied',
                    'OPEN', 'MEDIUM', '{"change_rationale":"test"}'::jsonb)
        """, (OTHER,))
        expect_db_error(conn, """
            UPDATE public.work_items SET status='CLOSED', completion_evidence='[]'::jsonb
            WHERE id='WI-TEST'
        """)
        expect_db_error(conn, """
            INSERT INTO public.relationship_edges
            (id,owner_id,edge_type,source_id,target_id,status,evidence_refs,rationale,change_rationale)
            VALUES ('RE-BAD',%s,'RELATED_TO','EV-TEST','EV-OTHER','CANDIDATE','[]'::jsonb,'why','test')
        """, (OWNER,))
        expect_db_error(conn, """
            INSERT INTO public.relationship_edges
            (id,owner_id,edge_type,source_id,target_id,status,evidence_refs,rationale,change_rationale)
            VALUES ('RE-ORPHAN',%s,'RELATED_TO','MISSING-SOURCE','PERSON-TEST','CANDIDATE',
                    '["EV-TEST"]'::jsonb,'Endpoint is absent','integration test')
        """, (OWNER,))
        expect_db_error(conn, """
            INSERT INTO public.source_dependency_groups
            (id,owner_id,dependency_type,member_source_ids,origin_source_ids,independence_assessment,rationale,change_rationale)
            VALUES ('DG-ORPHAN',%s,'COPY','["MISSING-SOURCE"]'::jsonb,'["MISSING-SOURCE"]'::jsonb,
                    'UNASSESSED','Source does not exist','integration test')
        """, (OWNER,))
        expect_db_error(conn, """
            INSERT INTO public.research_conflicts
            (id,owner_id,conflict_statement,position_a,position_b,status,change_rationale)
            VALUES ('CF-ORPHAN',%s,'Conflict','{"statement":"A","evidence_refs":["MISSING-EVIDENCE"]}'::jsonb,
                    '{"statement":"B","evidence_refs":["EV-TEST"]}'::jsonb,'OPEN','integration test')
        """, (OWNER,))
        expect_db_error(conn, """
            INSERT INTO public.research_conflicts
            (id,owner_id,conflict_statement,position_a,position_b,status,change_rationale)
            VALUES ('CF-BAD',%s,'Conflict','{"statement":"A","evidence_refs":[]}'::jsonb,
                    '{"statement":"B","evidence_refs":["EV-TEST"]}'::jsonb,'OPEN','test')
        """, (OWNER,))
        conn.execute("RESET ROLE")
        expect_db_error(conn, """
            UPDATE public.audit_events SET rationale = 'tampered by owner' WHERE entity_id = 'WI-TEST'
        """)
        conn.commit()


if __name__ == "__main__":
    main()
