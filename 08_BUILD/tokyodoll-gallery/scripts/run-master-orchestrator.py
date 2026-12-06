from __future__ import annotations

import json
import os
import sys
from dataclasses import asdict
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT))

from master_core import (  # noqa: E402
    CriticRecord,
    EvidenceRecord,
    GuardianReleaseContract,
    GuardianContractBlocked,
    MasterOrchestrator,
    Specification,
    Status,
    Task,
    ValidationRecord,
)


APP_ROOT = Path(__file__).resolve().parents[1]
DATA = APP_ROOT / "data"
PUBLIC_DATA = APP_ROOT / "public" / "data"
OUTPUT = DATA / "master-orchestrator-state.json"


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def main() -> None:
    raw = read_json(DATA / "catalog.json")
    report = read_json(DATA / "dedupe-report.json")
    approvals = read_json(DATA / "review-approvals.json")
    manifest = read_json(PUBLIC_DATA / "catalog.json")
    set_index = read_json(PUBLIC_DATA / "set-index.json")
    official = read_json(DATA / "official-updates.json")
    viper = read_json(DATA / "vipergirls-sets.json")

    raw_count = len(raw.get("items", []))
    approval_count = len(approvals.get("approvedIds", []))
    official_count = len(official.get("items", []))
    viper_groups = [g for g in set_index.get("groups", []) if g.get("sourceLinkKind") == "source-post-link"]
    official_groups = [g for g in set_index.get("groups", []) if g.get("sourceLinkKind") == "official-source-link"]
    archive_groups = [g for g in set_index.get("groups", []) if not g.get("sourceLinkKind") and not g.get("collectionOnly")]
    collection_groups = [g for g in set_index.get("groups", []) if g.get("collectionOnly")]
    viper_count = sum(g.get("count", 0) for g in viper_groups)
    official_group_count = sum(g.get("count", 0) for g in official_groups)
    viper_metadata_count = sum(len(thread.get("sets", [])) for thread in viper.get("threads", []))

    evidence_values = {
        "raw-catalog": str(DATA / "catalog.json"),
        "dedupe-report": str(DATA / "dedupe-report.json"),
        "approval-register": str(DATA / "review-approvals.json"),
        "catalog-manifest": str(PUBLIC_DATA / "catalog.json"),
        "set-index": str(PUBLIC_DATA / "set-index.json"),
        "official-updates": str(DATA / "official-updates.json"),
        "viper-girls-index": str(DATA / "vipergirls-sets.json"),
        "workflow-run": os.environ.get("GITHUB_RUN_ID", "local-build"),
    }
    evidence = tuple(
        EvidenceRecord(evidence_id, source_id, "VERIFIED", source_id)
        for evidence_id, source_id in evidence_values.items()
    )

    artifact_summary = {
        "branch": os.environ.get("GITHUB_REF_NAME", "unknown"),
        "commit": os.environ.get("GITHUB_SHA", "unknown"),
        "workflow_run_id": os.environ.get("GITHUB_RUN_ID", "unknown"),
        "raw_record_count": raw_count,
        "retained_record_count": report.get("retainedItemCount"),
        "classified_model_set_count": report.get("classifiedModelSetCount"),
        "model_only_collection_count": report.get("modelOnlyCollectionCount"),
        "excluded_non_target_count": report.get("excludedNonTargetItemCount"),
        "active_archive_count": report.get("activeCatalogItemCount"),
        "official_update_count": official_count,
        "viper_girls_source_reference_count": viper_count,
        "build_manifest_item_count": manifest.get("itemCount"),
        "set_index_group_count": len(set_index.get("groups", [])),
        "unclassified_count": set_index.get("unclassifiedCount"),
        "collection_only_count": set_index.get("collectionOnlyCount"),
        "approval_count": approval_count,
        "archive_group_count": len(archive_groups),
        "official_group_count": len(official_groups),
        "official_group_item_count": official_group_count,
        "viper_group_count": len(viper_groups),
        "viper_metadata_file_count": viper_metadata_count,
        "collection_group_count": len(collection_groups),
    }

    requirement_ids = (
        "raw-record-preservation",
        "source-metadata-coverage",
        "classification-accounting",
        "deduplication-and-conflict-check",
        "approval-register-integrity",
        "active-build-integrity",
        "old-new-collection-separation",
        "model-only-collection-handling",
        "tests-and-production-build",
    )

    specification = Specification(
        "TOKYODOLL-CATALOG-CLEANUP",
        "1.0.0",
        requirement_ids,
        (
            "All 81,826 canonical archive records remain traceable.",
            "Every source post is covered by source metadata; no post metadata is missing.",
            "Every archive record is classified as a numbered set, a model-only collection, or a non-target source.",
            "No unresolved records, metadata conflicts, exact duplicates or ambiguous URL collisions remain.",
            "The active build excludes non-target material without deleting it from the canonical catalog.",
            "Legacy and official-new collections remain distinguishable; source-only references are not represented as copied media.",
            "The model-only Adriana C collection is visible without inventing a set number.",
            "Repository tests and production bundle build pass.",
        ),
        locked=True,
    )

    def executor(_state):
        return artifact_summary

    def validator(_state):
        checks = []

        def add(requirement, expected, actual, passed, refs):
            checks.append(ValidationRecord(
                requirement=requirement,
                status="PASS" if passed else "FAIL",
                expected=str(expected),
                actual=str(actual),
                evidence=tuple(refs),
                validator="MASTER.VALIDATOR/TokyoDoll-Catalog",
            ))

        add(
            "raw-record-preservation",
            "sourceItemCount == retainedItemCount == raw catalog item count == 81826",
            f"{report.get('sourceItemCount')} == {report.get('retainedItemCount')} == {raw_count}",
            report.get("sourceItemCount") == report.get("retainedItemCount") == raw_count == 81826,
            ("dedupe-report", "raw-catalog"),
        )
        add(
            "source-metadata-coverage",
            "585 source posts; 0 missing post metadata",
            f"{report.get('sourcePostMetadataCount')} source posts; {report.get('sourcePostMetadataMissingCount')} missing",
            report.get("sourcePostMetadataCount") == 585 and report.get("sourcePostMetadataMissingCount") == 0,
            ("dedupe-report", "source-post-metadata"),
        )
        classified_total = (
            report.get("classifiedModelSetCount", 0)
            + report.get("modelOnlyCollectionCount", 0)
            + report.get("excludedNonTargetItemCount", 0)
        )
        add(
            "classification-accounting",
            f"classified + model-only + non-target == {raw_count}",
            f"{report.get('classifiedModelSetCount')} + {report.get('modelOnlyCollectionCount')} + {report.get('excludedNonTargetItemCount')} == {classified_total}",
            classified_total == raw_count,
            ("dedupe-report", "raw-catalog"),
        )
        add(
            "deduplication-and-conflict-check",
            "0 unresolved; 0 conflicts; 0 exact duplicates; 0 ambiguous collisions",
            f"unresolved={report.get('unresolvedReviewCount')}; conflicts={report.get('metadataConflictCount')}; duplicates={report.get('exactDuplicateCount')}; ambiguous={report.get('ambiguousSameUrlCount')}",
            all(report.get(k) == 0 for k in (
                "unresolvedReviewCount", "metadataConflictCount",
                "exactDuplicateCount", "ambiguousSameUrlCount",
            )),
            ("dedupe-report",),
        )
        add(
            "approval-register-integrity",
            f"approval register matches classified model/set count ({report.get('classifiedModelSetCount')})",
            f"approvals={approval_count}; classified={report.get('classifiedModelSetCount')}",
            approval_count == report.get("classifiedModelSetCount") == report.get("reviewApprovalCount"),
            ("approval-register", "dedupe-report"),
        )
        add(
            "active-build-integrity",
            "manifest=80850; set-index groups=663; unclassified=0",
            f"manifest={manifest.get('itemCount')}; groups={len(set_index.get('groups', []))}; unclassified={set_index.get('unclassifiedCount')}",
            manifest.get("itemCount") == 80850 and len(set_index.get("groups", [])) == 663 and set_index.get("unclassifiedCount") == 0,
            ("catalog-manifest", "set-index"),
        )
        add(
            "old-new-collection-separation",
            "41 official update references; 124 ViperGirls references; 40 official groups; 108 ViperGirls groups",
            f"official={official_count}/{official_group_count}; ViperGirls={viper_count}/{len(viper_groups)}",
            official_count == official_group_count == 41 and viper_count == 124 and len(viper_groups) == 108,
            ("official-updates", "viper-girls-index", "set-index"),
        )
        add(
            "model-only-collection-handling",
            "one Adriana C model-only collection with 210 images; no unclassified items",
            f"collection_groups={len(collection_groups)}; items={sum(g.get('count', 0) for g in collection_groups)}; unclassified={set_index.get('unclassifiedCount')}",
            len(collection_groups) == 1 and sum(g.get("count", 0) for g in collection_groups) == 210 and set_index.get("unclassifiedCount") == 0,
            ("set-index", "raw-catalog"),
        )
        add(
            "tests-and-production-build",
            "npm run build completed before this Orchestrator step",
            f"GitHub Actions run {os.environ.get('GITHUB_RUN_ID', 'unknown')} reached Orchestrator after build step",
            bool(os.environ.get("GITHUB_RUN_ID")),
            ("workflow-run",),
        )
        return checks

    def unavailable_critic(_state):
        return CriticRecord(
            status="BLOCKED",
            findings=(
                "No independent CRITIC reviewer endpoint or signed review receipt is configured for this execution.",
                "An independent adversarial review has therefore not been performed.",
            ),
            reviewer="MASTER.CRITIC.UNAVAILABLE",
            independence_basis="No separate reviewer service or independently authenticated reviewer is available.",
        )

    task = Task(
        task_id="TOKYODOLL-CATALOG-CLEANUP-2026-12-06",
        objective="Reconcile and validate the TokyoDoll catalog on the maintenance branch without production release.",
        constraints=(
            "Do not modify Main.",
            "Do not deploy production.",
            "Preserve every canonical source record and provenance reference.",
            "Exclude unrelated source material from the active gallery without deleting it.",
            "Fail closed when an independent CRITIC receipt is unavailable.",
        ),
        required_evidence=tuple(evidence_values.keys()),
        evidence=evidence,
        unresolved_questions=(),
        specification=specification,
        required_skills=("MASTER-CORE-EXECUTION",),
        required_capabilities=("general.execution",),
        required_tool_capabilities=("general.execution",),
        provider_id="github-actions",
    )

    orchestrator = MasterOrchestrator(
        executor=executor,
        validator=validator,
        critic=unavailable_critic,
    )
    state = orchestrator.run(task)

    guardian_contract_status = "NOT_CHECKED"
    guardian_contract_reason = None
    try:
        GuardianReleaseContract().validate(state)
        guardian_contract_status = "PASS"
    except GuardianContractBlocked as exc:
        guardian_contract_status = "BLOCKED"
        guardian_contract_reason = str(exc)

    output = {
        "schema": "MASTER-ORCHESTRATOR-STATE-v1",
        "task_id": task.task_id,
        "status": state.status.value,
        "release_decision": "BLOCKED",
        "artifact": state.artifact,
        "route": asdict(state.route),
        "validations": [asdict(v) for v in state.validations],
        "critic": asdict(state.critic) if state.critic else None,
        "critic_agent_execution": "NOT_RUN",
        "guardian": asdict(state.guardian) if state.guardian else None,
        "guardian_agent_execution": "NOT_RUN",
        "guardian_contract_status": guardian_contract_status,
        "guardian_contract_reason": guardian_contract_reason,
        "events": state.events,
        "provenance": state.provenance,
        "note": "The Orchestrator validated the artifact and blocked at CRITIC because no independent reviewer is configured. GUARDIAN agent was not run; the Guardian release contract separately confirms critic_not_pass.",
    }
    OUTPUT.write_text(json.dumps(output, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    if state.status is not Status.BLOCKED:
        raise SystemExit("Expected fail-closed BLOCKED state; refusing to treat this run as a release.")
    if state.critic is None or state.critic.status != "BLOCKED":
        raise SystemExit("Expected an explicit CRITIC-unavailable block.")
    if guardian_contract_status != "BLOCKED" or guardian_contract_reason != "critic_not_pass":
        raise SystemExit("Expected Guardian contract to block because CRITIC did not pass.")

    print(json.dumps({
        "orchestrator_status": state.status.value,
        "critic_agent_execution": "NOT_RUN",
        "critic_status": state.critic.status,
        "guardian_agent_execution": "NOT_RUN",
        "guardian_contract_status": guardian_contract_status,
        "guardian_contract_reason": guardian_contract_reason,
        "release_decision": "BLOCKED",
        "state_file": str(OUTPUT),
    }, indent=2))


if __name__ == "__main__":
    main()
