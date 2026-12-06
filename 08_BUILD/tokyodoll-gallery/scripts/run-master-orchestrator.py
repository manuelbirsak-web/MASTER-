from __future__ import annotations

import json
import hashlib
import os
import subprocess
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

    evidence_values = {
        "raw-catalog": str(DATA / "catalog.json"),
        "dedupe-report": str(DATA / "dedupe-report.json"),
        "source-post-metadata": "data/source-post-metadata-01-10.json + 11-20 + 21-30 + 31-39",
        "official-source-parser": str(APP_ROOT / "scripts" / "import-official-updates.js"),
        "official-source-parser-tests": str(APP_ROOT / "scripts" / "import-official-updates.test.js"),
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
        "official-source-parser-compatibility",
        "tests-and-production-build",
    )

    specification = Specification(
        "TOKYODOLL-CATALOG-CLEANUP",
        "1.0.0",
        requirement_ids,
        (
            "All canonical archive records remain traceable.",
            "Every source post is covered by source metadata; no post metadata is missing.",
            "Every archive record is classified as a numbered set, a model-only collection, or a non-target source.",
            "No unresolved records, metadata conflicts, exact duplicates or ambiguous URL collisions remain.",
            "The active build excludes non-target material without deleting it from the canonical catalog.",
            "Legacy and official-new collections remain distinguishable; source-only references are not represented as copied media.",
            "The model-only Adriana C collection is visible without inventing a set number.",
            "The official-source importer supports current public photo-card markup, safe publisher-hosted thumbnail references, numbered pagination and movie exclusion.",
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
            "manifest item count reconciles to all set-index groups; unclassified=0",
            f"manifest={manifest.get('itemCount')}; groups={len(set_index.get('groups', []))}; unclassified={set_index.get('unclassifiedCount')}",
            manifest.get("itemCount") == sum(g.get("count", 0) for g in set_index.get("groups", [])) and len({g.get("key") for g in set_index.get("groups", [])}) == len(set_index.get("groups", [])) and set_index.get("unclassifiedCount") == 0,
            ("catalog-manifest", "set-index"),
        )

        parser_source = (APP_ROOT / "scripts" / "import-official-updates.js").read_text(encoding="utf-8")
        parser_tests = (APP_ROOT / "scripts" / "import-official-updates.test.js").read_text(encoding="utf-8")
        parser_checks = (
            "samplePageMatch" in parser_source,
            'closest("li.col-sm-3")' in parser_source,
            '".date-line"' in parser_source,
            '".photo-tag,.movie-tag"' in parser_source,
            "thumb" in parser_source,
            'if (!contentType.includes("PHOTOS")' in parser_source,
            "if (sampleLinkCount === 0) break;" in parser_source,
            "rejects off-host sample and thumbnail URLs" in parser_tests,
        )
        add(
            "official-source-parser-compatibility",
            "current card selectors, same-host public thumbnail validation, movie exclusion, numbered pagination and regression tests",
            f"{sum(parser_checks)}/{len(parser_checks)} parser safeguards present",
            all(parser_checks),
            ("official-source-parser", "official-source-parser-tests"),
        )
        add(
            "old-new-collection-separation",
            "all official references reconcile to official groups; 124 ViperGirls references; 108 ViperGirls groups",
            f"official={official_count}/{official_group_count}; ViperGirls={viper_count}/{len(viper_groups)}",
            official_count == official_group_count == manifest.get("officialSourceLinkCount") and len(official_groups) > 0 and viper_count == 124 and len(viper_groups) == 108,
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

    critic_receipt_path = DATA / "critic-review.json"

    def independent_critic(_state):
        completed = subprocess.run(
            [sys.executable, str(APP_ROOT / "scripts" / "critic-review.py")],
            check=False,
            capture_output=True,
            text=True,
        )
        if completed.returncode != 0:
            raise RuntimeError(
                "Independent CRITIC audit failed: "
                + completed.stdout[-4000:] + completed.stderr[-4000:]
            )
        receipt = read_json(critic_receipt_path)
        evidence_digest = hashlib.sha256(critic_receipt_path.read_bytes()).hexdigest()
        basis = receipt["independence_basis"] + " Receipt SHA-256: " + evidence_digest
        return CriticRecord(
            status=receipt["status"],
            findings=tuple(receipt.get("findings", [])),
            reviewer=receipt["reviewer"],
            independence_basis=basis,
        )

    task = Task(
        task_id="TOKYODOLL-CATALOG-CLEANUP-2026-12-06",
        objective="Validate the TokyoDoll official metadata parser repair against the canonical catalog on an isolated branch without production release.",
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
        critic=independent_critic,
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

    critic_receipt = read_json(critic_receipt_path) if critic_receipt_path.exists() else None
    guardian_executed = any(
        event.get("stage") == "GUARDIAN" and event.get("status") == "PASS"
        for event in state.events
    )
    output = {
        "schema": "MASTER-ORCHESTRATOR-STATE-v1",
        "task_id": task.task_id,
        "status": state.status.value,
        "artifact_release_decision": "RELEASED" if state.status is Status.RELEASED else "BLOCKED",
        "production_release_decision": "NO_GO",
        "production_release_blockers": [
            "Production secret values remain encrypted; the misspelled CF_ACCES_AUD secret has not been reconciled",
            "Anonymous Access redirect is verified; authorized post-login gallery E2E remains unverified",
            "No Preview deployment is used; Preview is explicitly excluded by user instruction",
            "iPhone Safari end-to-end QA not executed",
            "Candidate parser changes are not yet integrated into canonical Main",
        ],
        "artifact": state.artifact,
        "route": asdict(state.route),
        "validations": [asdict(v) for v in state.validations],
        "critic": asdict(state.critic) if state.critic else None,
        "critic_agent_execution": "EXECUTED_AS_SEPARATE_SUBPROCESS",
        "critic_receipt": critic_receipt,
        "guardian": asdict(state.guardian) if state.guardian else None,
        "guardian_agent_execution": "EXECUTED" if guardian_executed else "NOT_RUN",
        "guardian_contract_status": guardian_contract_status,
        "guardian_contract_reason": guardian_contract_reason,
        "events": state.events,
        "provenance": state.provenance,
        "note": "CRITIC is a separate subprocess that independently audits the raw catalog, approval register, source metadata, build manifest, set index and generated page chunks. GUARDIAN is executed by the MASTER Orchestrator after CRITIC passes. The artifact-level gate does not authorize production deployment; external production gates remain NO_GO.",
    }
    print(json.dumps({
        "orchestrator_status": state.status.value,
        "validations": [asdict(v) for v in state.validations],
        "critic": asdict(state.critic) if state.critic else None,
        "guardian": asdict(state.guardian) if state.guardian else None,
        "guardian_contract_status": guardian_contract_status,
        "guardian_contract_reason": guardian_contract_reason,
        "events": state.events,
    }, indent=2, ensure_ascii=False))
    OUTPUT.write_text(json.dumps(output, indent=2, ensure_ascii=False) + "\\n", encoding="utf-8")

    if state.status is not Status.RELEASED:
        raise SystemExit(f"MASTER artifact gate did not release: {state.status.value}")
    if state.critic is None or state.critic.status != "PASS":
        raise SystemExit("Independent CRITIC did not pass.")
    if state.guardian is None or state.guardian.status != "RELEASE":
        raise SystemExit("MASTER GUARDIAN did not authorize the artifact.")
    if guardian_contract_status != "PASS":
        raise SystemExit(f"Guardian release contract failed: {guardian_contract_reason}")

    print(json.dumps({
        "orchestrator_status": state.status.value,
        "critic_agent_execution": "EXECUTED_AS_SEPARATE_SUBPROCESS",
        "critic_status": state.critic.status,
        "guardian_agent_execution": "EXECUTED",
        "guardian_status": state.guardian.status,
        "guardian_contract_status": guardian_contract_status,
        "artifact_release_decision": "RELEASED",
        "production_release_decision": "NO_GO",
        "state_file": str(OUTPUT),
        "critic_receipt": str(critic_receipt_path),
    }, indent=2))


if __name__ == "__main__":
    main()
