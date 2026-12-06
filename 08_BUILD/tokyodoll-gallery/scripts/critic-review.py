from __future__ import annotations

import hashlib
import json
from pathlib import Path
from urllib.parse import urlparse

APP = Path(__file__).resolve().parents[1]
DATA = APP / "data"
PUBLIC = APP / "public" / "data"
OUT = DATA / "critic-review.json"


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def valid_http_url(value):
    try:
        parsed = urlparse(value or "")
        return parsed.scheme in {"http", "https"} and bool(parsed.netloc)
    except Exception:
        return False


def main():
    raw = load(DATA / "catalog.json")
    report = load(DATA / "dedupe-report.json")
    approvals = load(DATA / "review-approvals.json")
    official = load(DATA / "official-updates.json")
    viper = load(DATA / "vipergirls-sets.json")
    manifest = load(PUBLIC / "catalog.json")
    index = load(PUBLIC / "set-index.json")

    findings = []
    checks = []

    def check(code, condition, actual, expected):
        passed = bool(condition)
        checks.append({
            "check": code,
            "status": "PASS" if passed else "FAIL",
            "expected": expected,
            "actual": actual,
        })
        if not passed:
            findings.append(f"{code}: expected {expected}; observed {actual}")

    items = raw.get("items", [])
    item_ids = [item.get("id") for item in items]
    unique_ids = {value for value in item_ids if value}
    check("canonical-record-count", len(items) == 81826, len(items), 81826)
    check("canonical-identifiers-present-and-unique",
          len(item_ids) == len(unique_ids) and None not in item_ids,
          f"{len(unique_ids)} unique IDs for {len(item_ids)} records",
          "every canonical record has one unique non-empty ID")

    model_sets = [x for x in items if x.get("sourceClassification") not in {"non-target", "model-only-collection"}]
    model_only = [x for x in items if x.get("sourceClassification") == "model-only-collection"]
    non_target = [x for x in items if x.get("sourceClassification") == "non-target"]
    unclassified = [
        x for x in items
        if x.get("sourceClassification") not in {"non-target", "model-only-collection"}
        and (not x.get("model") or not x.get("set") or x.get("metadataConflict")
             or x.get("extractionStatus") == "needs-review")
    ]
    check("classification-accounting",
          len(model_sets) == 80475 and len(model_only) == 210 and len(non_target) == 1141
          and len(model_sets) + len(model_only) + len(non_target) == len(items),
          {"model_set": len(model_sets), "model_only": len(model_only),
           "non_target": len(non_target), "total": len(items)},
          {"model_set": 80475, "model_only": 210, "non_target": 1141, "total": 81826})
    check("no-unclassified-target-records", len(unclassified) == 0,
          len(unclassified), 0)
    check("model-only-collection-is-explicit",
          all(x.get("model") and x.get("sourceCollectionLabel") for x in model_only),
          sum(bool(x.get("model") and x.get("sourceCollectionLabel")) for x in model_only),
          "210 model-only records have model and source collection label")
    check("non-target-records-are-explicit",
          all(x.get("sourceExclusionReason") and x.get("catalogKind") == "non-tokyodoll-source"
              for x in non_target),
          sum(bool(x.get("sourceExclusionReason") and x.get("catalogKind") == "non-tokyodoll-source")
              for x in non_target),
          "all 1,141 excluded records retain explicit exclusion provenance")

    approved_ids = approvals.get("approvedIds", [])
    approved_set = set(approved_ids)
    model_set_ids = {x.get("id") for x in model_sets}
    check("approval-register-unique", len(approved_ids) == len(approved_set),
          len(approved_ids) - len(approved_set), 0)
    check("approval-register-exactly-matches-classified-records",
          approved_set == model_set_ids and len(approved_ids) == 80475,
          {"approvals": len(approved_set), "classified": len(model_set_ids),
           "missing": len(model_set_ids - approved_set), "extra": len(approved_set - model_set_ids)},
          "80,475 approvals and exact ID-set equality")

    check("dedupe-report-has-no-open-exceptions",
          all(report.get(k) == 0 for k in (
              "unresolvedReviewCount", "metadataConflictCount",
              "exactDuplicateCount", "ambiguousSameUrlCount",
              "sourcePostMetadataMissingCount")),
          {k: report.get(k) for k in (
              "unresolvedReviewCount", "metadataConflictCount",
              "exactDuplicateCount", "ambiguousSameUrlCount",
              "sourcePostMetadataMissingCount")},
          "all five exception counts are zero")

    metadata_files = sorted(DATA.glob("source-post-metadata-*.json"))
    metadata_posts = []
    metadata_file_valid = True
    for path in metadata_files:
        payload = load(path)
        if payload.get("metadataOnly") is not True or not isinstance(payload.get("posts"), list):
            metadata_file_valid = False
        metadata_posts.extend(payload.get("posts", []))
    post_ids = [str(x.get("postId")) for x in metadata_posts if x.get("postId")]
    check("source-post-metadata-coverage",
          metadata_file_valid and len(metadata_files) == 4 and len(metadata_posts) == 585
          and len(post_ids) == len(set(post_ids)) == 585
          and report.get("sourcePostMetadataCount") == 585
          and report.get("sourcePostMetadataMissingCount") == 0,
          {"files": len(metadata_files), "posts": len(metadata_posts),
           "unique_post_ids": len(set(post_ids)),
           "report_posts": report.get("sourcePostMetadataCount"),
           "missing": report.get("sourcePostMetadataMissingCount")},
          "4 metadata-only files, 585 unique posts, 0 missing")

    official_items = official.get("items", [])
    def valid_official_thumbnail(value):
        if not value:
            return True
        try:
            parsed = urlparse(value)
            return (
                parsed.scheme == "https"
                and parsed.hostname == "www.tokyodoll.tv"
                and (parsed.path.startswith("/sample/") or parsed.path.startswith("/thumb/"))
            )
        except Exception:
            return False

    official_valid = all(
        x.get("model") and x.get("set") and valid_http_url(x.get("originalUrl"))
        and urlparse(x.get("originalUrl")).hostname == "www.tokyodoll.tv"
        and x.get("catalogKind") == "official-source-link"
        and x.get("originalKind") == "official-sample-page"
        and valid_official_thumbnail(x.get("thumbnailUrl"))
        for x in official_items
    )
    check("official-new-collection-is-metadata-only",
          len(official_items) > 0 and official_valid,
          {"count": len(official_items), "valid_references": sum(
              bool(x.get("model") and x.get("set") and valid_http_url(x.get("originalUrl"))
                   and urlparse(x.get("originalUrl")).hostname == "www.tokyodoll.tv"
                   and x.get("catalogKind") == "official-source-link"
                   and x.get("originalKind") == "official-sample-page"
                   and valid_official_thumbnail(x.get("thumbnailUrl"))) for x in official_items),
           "remote_official_thumbnails": sum(bool(x.get("thumbnailUrl")) for x in official_items)},
          "all official sample-page references are valid; optional thumbnails remain remote on the publisher host")

    viper_items = viper.get("items", [])
    check("vipergirls-source-index-is-metadata-only",
          viper.get("metadataOnly") is True and len(viper_items) == 124
          and all(valid_http_url(x.get("sourcePost") or x.get("url") or x.get("sourceUrl"))
                  for x in viper_items),
          {"metadataOnly": viper.get("metadataOnly"), "items": len(viper_items)},
          "metadataOnly=true and 124 valid source references")

    groups = index.get("groups", [])
    group_keys = [x.get("key") for x in groups]
    archive_groups = [x for x in groups if not x.get("sourceLinkKind") and not x.get("collectionOnly")]
    official_groups = [x for x in groups if x.get("sourceLinkKind") == "official-source-link"]
    viper_groups = [x for x in groups if x.get("sourceLinkKind") == "source-post-link"]
    collection_groups = [x for x in groups if x.get("collectionOnly")]
    group_item_count = sum(x.get("count", 0) for x in groups)
    check("set-index-group-integrity",
          len(groups) == len(set(group_keys))
          and index.get("unclassifiedCount") == 0,
          {"groups": len(groups), "unique_keys": len(set(group_keys)),
           "unclassified": index.get("unclassifiedCount")},
          "all set-index groups have unique keys and 0 unclassified")
    check("old-new-source-groups-remain-separated",
          len(archive_groups) == 514 and len(official_groups) == len({(x.get("model"), x.get("set")) for x in official.get("items", [])})
          and sum(x.get("count", 0) for x in official_groups) == len(official.get("items", []))
          and len(viper_groups) == 108
          and sum(x.get("count", 0) for x in viper_groups) == 124,
          {"archive_groups": len(archive_groups), "official_groups": len(official_groups),
           "official_items": sum(x.get("count", 0) for x in official_groups),
           "viper_groups": len(viper_groups),
           "viper_items": sum(x.get("count", 0) for x in viper_groups)},
          "514 archive groups, official groups/items reconcile to official metadata, 108 ViperGirls groups/124 items")
    check("model-only-collection-group",
          len(collection_groups) == 1
          and sum(x.get("count", 0) for x in collection_groups) == 210
          and index.get("collectionOnlyCount") == 210,
          {"groups": len(collection_groups),
           "items": sum(x.get("count", 0) for x in collection_groups),
           "index_count": index.get("collectionOnlyCount")},
          "one model-only group containing 210 items")
    check("build-manifest-reconciles-to-index",
          manifest.get("itemCount") == group_item_count
          and manifest.get("collectionOnlyItemCount") == 210
          and manifest.get("officialSourceLinkCount") == len(official.get("items", []))
          and manifest.get("viperGirlsSourcePostCount") == 124,
          {"manifest_items": manifest.get("itemCount"), "group_items": group_item_count,
           "collection_items": manifest.get("collectionOnlyItemCount"),
           "official_refs": manifest.get("officialSourceLinkCount"),
           "viper_refs": manifest.get("viperGirlsSourcePostCount")},
          "manifest and grouped items reconcile with 210 collection, official metadata, and 124 ViperGirls references")


    parser_path = APP / "scripts" / "import-official-updates.js"
    parser_test_path = APP / "scripts" / "import-official-updates.test.js"
    parser_source = parser_path.read_text(encoding="utf-8")
    parser_tests = parser_test_path.read_text(encoding="utf-8")
    check("official-source-live-card-markup",
          'closest("li.col-sm-3")' in parser_source
          and '".date-line"' in parser_source
          and '".photo-tag,.movie-tag"' in parser_source
          and "samplePageMatch" in parser_source,
          {"list_item_selector": 'closest("li.col-sm-3")' in parser_source,
           "date_selector": '".date-line"' in parser_source,
           "type_selector": '".photo-tag,.movie-tag"' in parser_source,
           "relative_sample_resolution": "samplePageMatch" in parser_source},
          "current public card structure and relative sample URLs are parsed")
    check("official-source-remote-thumbnail-safety",
          "www.tokyodoll.tv" in parser_source and "thumb" in parser_source
          and "arrayBuffer(" not in parser_source and "Buffer.from(" not in parser_source,
          {"official_host_allowlist": "www.tokyodoll.tv" in parser_source,
           "thumbnail_path_allowlist": "/thumb/" in parser_source,
           "no_binary_image_fetch": "arrayBuffer(" not in parser_source and "Buffer.from(" not in parser_source},
          "only publisher-hosted thumbnail URLs are retained; image bytes are not downloaded")
    check("official-source-photo-only-and-pagination",
          'if (!contentType.includes("PHOTOS")' in parser_source
          and "if (sampleLinkCount === 0) break;" in parser_source
          and "rejects off-host sample and thumbnail URLs" in parser_tests,
          {"movie_exclusion": 'if (!contentType.includes("PHOTOS")' in parser_source,
           "numbered_pagination": "if (sampleLinkCount === 0) break;" in parser_source,
           "off_host_regression": "rejects off-host sample and thumbnail URLs" in parser_tests},
          "photo-only import, numbered pagination, and off-host rejection are regression-tested")

    page_files = manifest.get("pageFiles", [])
    built_items = 0
    page_errors = []
    for relative in page_files:
        path = PUBLIC / relative
        if not path.is_file():
            page_errors.append(f"missing:{relative}")
            continue
        chunk = load(path)
        if not isinstance(chunk.get("items"), list) or not chunk["items"]:
            page_errors.append(f"empty-or-invalid:{relative}")
            continue
        built_items += len(chunk["items"])
    check("built-page-chunks-match-manifest",
          bool(page_files) and not page_errors and built_items == manifest.get("itemCount"),
          {"page_files": len(page_files), "built_items": built_items, "errors": page_errors[:10]},
          f"all manifest chunks exist and sum to {manifest.get('itemCount')} items")

    result = {
        "schema": "MASTER-CRITIC-RECEIPT-v1",
        "reviewer": "MASTER-CRITIC-INDEPENDENT-AUDIT-v1",
        "independence_basis": (
            "Separate Python subprocess with independently implemented checks; "
            "reads canonical and built artifacts directly; imports neither the catalog cleanup "
            "implementation nor the MASTER Validator; receipt bound to SHA-256 of evidence."
        ),
        "status": "PASS" if not findings else "FAIL",
        "checks": checks,
        "findings": findings,
        "evidence": {
            "raw_catalog_sha256": hashlib.sha256((DATA / "catalog.json").read_bytes()).hexdigest(),
            "dedupe_report_sha256": hashlib.sha256((DATA / "dedupe-report.json").read_bytes()).hexdigest(),
            "approval_register_sha256": hashlib.sha256((DATA / "review-approvals.json").read_bytes()).hexdigest(),
            "build_manifest_sha256": hashlib.sha256((PUBLIC / "catalog.json").read_bytes()).hexdigest(),
            "set_index_sha256": hashlib.sha256((PUBLIC / "set-index.json").read_bytes()).hexdigest(),
            "official_parser_sha256": hashlib.sha256(parser_path.read_bytes()).hexdigest(),
            "official_parser_tests_sha256": hashlib.sha256(parser_test_path.read_bytes()).hexdigest(),
        },
    }
    OUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({
        "critic_status": result["status"],
        "checks": len(checks),
        "passed": sum(x["status"] == "PASS" for x in checks),
        "failed": len(findings),
        "receipt": str(OUT),
    }, indent=2))
    if findings:
        print(json.dumps({"failed_checks": [x for x in checks if x["status"] == "FAIL"], "findings": findings}, indent=2, ensure_ascii=False))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
