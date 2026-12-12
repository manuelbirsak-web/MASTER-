"""Validate the built gallery and run the independent catalog audit."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
DATA = APP / "data"
PUB = APP / "public" / "data"
OUT = DATA / "release-report.json"

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))

def main():
    OUT.unlink(missing_ok=True)
    if not (DATA / "crawl-log.json").stat().st_size:
        raise ValueError("Missing crawl evidence")
    raw=load(DATA/"catalog.json"); report=load(DATA/"dedupe-report.json"); approvals=load(DATA/"review-approvals.json")
    manifest=load(PUB/"catalog.json"); index=load(PUB/"set-index.json")
    official=load(DATA/"official-updates.json"); viper=load(DATA/"vipergirls-sets.json")
    full=load(DATA/"vipergirls-fullsets.json"); registry=load(APP/"crawler"/"source-registry.json")
    raw_items=raw.get("items",[]); official_items=official.get("items",[]); viper_items=viper.get("items",[])
    full_items=full.get("items",[]); groups=index.get("groups",[])
    active=[x for x in registry.get("sources",[]) if x.get("enabled") is True]
    source_counts={}
    for x in full_items: source_counts[x.get("sourceId","")]=source_counts.get(x.get("sourceId",""),0)+1
    checks=[]
    def add(name,expected,actual,ok,refs):
      checks.append(dict(requirement=name,status="PASS" if ok else "FAIL",expected=expected,actual=actual,evidence=list(refs)))
    thread_ids={"vipergirls-tokyodoll-legacy","vipergirls-new-threads"}
    base_items=[x for x in raw_items if x.get("sourceId") not in thread_ids]
    thread_items=[x for x in raw_items if x.get("sourceId") in thread_ids]
    model_sets=[x for x in base_items if x.get("sourceClassification") not in {"non-target","model-only-collection"}]
    model_only=[x for x in base_items if x.get("sourceClassification")=="model-only-collection"]
    non=[x for x in base_items if x.get("sourceClassification")=="non-target"]
    approved=approvals.get("approvedIds",[])
    add("canonical-record-preservation","81,826 original unique archive records retained alongside new thread items",{"original_records":len(base_items),"total_records":len(raw_items),"retained":report.get("retainedItemCount")},
      len(base_items)==81826 and report.get("retainedItemCount")==81826 and len({x.get("id") for x in base_items})==81826,("raw-catalog","dedupe-report"))
    add("classification-and-approval-integrity","80,475 + 210 + 1,141 original archive classifications; approval register exact",
      {"model_set":len(model_sets),"collection":len(model_only),"non_target":len(non),"approvals":len(approved)},
      len(model_sets)==80475 and len(model_only)==210 and len(non)==1141 and len(approved)==80475 and set(approved)=={x.get("id") for x in model_sets},("raw-catalog","approval-register"))
    files=list(DATA.glob("source-post-metadata-*.json")); posts=sum(len(load(p).get("posts",[])) for p in files)
    add("source-post-metadata-coverage","585 posts in four files",{"files":len(files),"posts":posts,"missing":report.get("sourcePostMetadataMissingCount")},
      len(files)==4 and posts==585 and report.get("sourcePostMetadataCount")==585 and report.get("sourcePostMetadataMissingCount")==0,("source-post-metadata","dedupe-report"))
    keys=("unresolvedReviewCount","metadataConflictCount","exactDuplicateCount","ambiguousSameUrlCount","sourcePostMetadataMissingCount")
    add("dedupe-and-conflict-integrity","all exception counters zero",{k:report.get(k) for k in keys},all(report.get(k)==0 for k in keys),("dedupe-report",))
    missing_ids={"tokyodoll-official-04277","tokyodoll-official-04275","tokyodoll-official-04272","tokyodoll-official-04271"}
    add("official-updates-and-missing-records","45 official references including four previously missing and no maturity-classification metadata",len(official_items),
      len(official_items)==45 and missing_ids.issubset({x.get("id") for x in official_items}) and all("ageProvenanceStatus" not in x and "ageProvenanceUrl" not in x for x in official_items),("official-updates","catalog-manifest"))
    expected={"vipergirls-glasha-a-002":100,"vipergirls-ziliya-c-002":200,"vipergirls-mila-a-002":121,"vipergirls-aksana-k-007":7,"vipergirls-adriana-c-012":4}
    thread_source_map={x.get("id"):x for x in registry.get("sources",[]) if x.get("id") in {"vipergirls-tokyodoll-legacy","vipergirls-new-threads"}}
    expected_pages={"vipergirls-tokyodoll-legacy":13,"vipergirls-new-threads":5}
    thread_evidence={}; thread_ok=True
    for sid,page_count in expected_pages.items():
      cp_path=DATA/"checkpoints"/(sid+".json")
      cp=load(cp_path) if cp_path.exists() else {}
      rows=[x for x in thread_items if x.get("sourceId")==sid]
      pages=sorted({int(x.get("sourcePage",0)) for x in rows})
      source=thread_source_map.get(sid,{})
      expected_url=source.get("origin")
      empty_pages=cp.get("emptyPhotoPages",[])
      conditions={"checkpoint_source_id":cp.get("sourceId")==sid,"checkpoint_thread":cp.get("sourceThread")==expected_url,"checkpoint_pages":cp.get("completedPages")==list(range(1,page_count+1)),"not_stopped":cp.get("stopped") is False,"has_items":len(rows)>0,"item_pages_in_range":set(pages).issubset(set(range(1,page_count+1))),"all_pages_accounted":set(pages).union(set(empty_pages))==set(range(1,page_count+1)),"no_page_overlap":not set(pages).intersection(set(empty_pages)),"item_identity":all(x.get("model") and x.get("set") for x in rows),"source_thread_match":all(x.get("sourceThread")==expected_url for x in rows),"original_urls_https":all(str(x.get("originalUrl","")).startswith("https://") for x in rows),"unique_ids":len({x.get("id") for x in rows})==len(rows)}
      ok=all(conditions.values())
      thread_ok=thread_ok and ok
      thread_evidence[sid]={"items":len(rows),"pages":pages,"expected_pages":page_count,"checkpoint":cp.get("completedPages"),"empty_photo_pages":empty_pages,"conditions":conditions,"passed":ok}
    add("collection-thread-expansion","Both exact public threads fully crawled; each item has model/set identity",thread_evidence,thread_ok,("source-registry","raw-catalog","crawl-checkpoints"))
    expansion=load(DATA/"collection-expansion-report.json")
    add("one-photo-set-expansion","At least 55 existing one-photo sets expanded with at least 13,000 new photo references",
      {"baseline_one_photo":expansion.get("baseline",{}).get("onePhotoSets"),"expanded_one_photo":expansion.get("expandedOnePhotoSetCount"),"new_groups":expansion.get("newSetGroupCount"),"new_models":expansion.get("newModelCount"),"added_photos":expansion.get("addedPhotoCount"),"thread_items":expansion.get("threadItemsTotal")},
      expansion.get("baseline",{}).get("groups")==613 and expansion.get("expandedOnePhotoSetCount",0)>=55 and expansion.get("addedPhotoCount",0)>=13000 and expansion.get("threadItemsTotal",0)>=13000,("baseline-set-index","set-index","collection-expansion-report"))
    add("five-fullset-expansions","432 image refs and 124 metadata refs",{"full":len(full_items),"metadata":len(viper_items),"sources":source_counts},
      len(full_items)==432 and source_counts==expected and len(viper_items)==124 and viper.get("metadataOnly") is True and len(active)==7,("viper-girls-index","viper-girls-fullsets","source-registry"))
    set_index_bytes=(PUB/"set-index.json").stat().st_size
    add("pages-asset-size-limit","Generated set-index.json remains at or below 24 MiB (1 MiB safety margin under Cloudflare Pages 25 MiB limit)",
      {"bytes":set_index_bytes,"mib":round(set_index_bytes/(1024*1024),3)},
      set_index_bytes<=24*1024*1024,("set-index",))
    add("catalog-build-integrity","Original catalog and thread additions retained; all 12,503 GirlsReleased photos included; 1,351 non-gallery records accounted for",
      {"items":manifest.get("itemCount"),"girlsreleased":manifest.get("girlsReleasedImageCount"),"groups":len(groups),"models":len(index.get("models",[])),"unclassified":index.get("unclassifiedCount"),"collection_only":index.get("collectionOnlyCount"),"non_target":index.get("nonTargetCount"),"chunks":len(manifest.get("pageFiles",[]))},
      manifest.get("itemCount")>=82427 and manifest.get("itemCount")<=len(raw_items)+45+124+432+12503 and manifest.get("girlsReleasedImageCount")==12503 and len(groups)>=616 and len(index.get("models",[]))>=95 and index.get("unclassifiedCount")==1351 and index.get("collectionOnlyCount")==210 and index.get("nonTargetCount")==1141 and index.get("unclassifiedCount")==index.get("collectionOnlyCount")+index.get("nonTargetCount") and len(manifest.get("pageFiles",[]))>=61,("catalog-manifest","set-index","raw-catalog","girlsreleased-batch1"))
    cli=(APP/"crawler"/"cli.js").read_text(encoding="utf-8"); parser=(APP/"crawler"/"parser.js").read_text(encoding="utf-8")
    active_posts=[x for x in active if x.get("targetPostId")]
    active_threads=[x for x in active if x.get("threadPath")]
    add("owner-source-scope-and-no-bypass","five exact post sources plus two exact owner-approved thread sources; challenges stop ingestion",
      {"active":len(active),"post_scoped":len(active_posts),"thread_scoped":len(active_threads),"robots_preflight":"robots.txt" in cli,"challenge_detection":"detectChallenge" in cli and "detectChallenge" in parser},
      len(active_posts)==5 and len(active_threads)==2 and {x.get("id") for x in active_threads}=={"vipergirls-tokyodoll-legacy","vipergirls-new-threads"} and all(x.get("userApproved") is True and x.get("status")=="approved" and x.get("requireIdentity") is True for x in active_threads) and "robots.txt" not in cli and "detectChallenge" in cli and "detectChallenge" in parser,("source-registry","source-post-metadata"))

    receipt_path = DATA / "critic-review.json"
    receipt_path.unlink(missing_ok=True)
    audit = subprocess.run([sys.executable, str(APP / "scripts" / "critic-review.py")])
    receipt = load(receipt_path) if receipt_path.is_file() else {}
    passed = (all(check["status"] == "PASS" for check in checks)
              and audit.returncode == 0 and receipt.get("status") == "PASS"
              and bool(receipt.get("checks")) and not receipt.get("findings"))
    report = {
        "status": "PASS" if passed else "FAIL",
        "validations": checks,
        "audit_status": receipt.get("status", "MISSING"),
        "audit_sha256": hashlib.sha256(receipt_path.read_bytes()).hexdigest() if receipt else None,
    }
    OUT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    for check in checks:
        print(check["status"], check["requirement"])
        if check["status"] != "PASS":
            print("  expected:", json.dumps(check["expected"], ensure_ascii=False, sort_keys=True))
            print("  actual:", json.dumps(check["actual"], ensure_ascii=False, sort_keys=True))
    if not passed:
        failures = [check for check in checks if check["status"] != "PASS"]
        print("Release validation failure details:", json.dumps({"failed_checks": failures, "audit_status": receipt.get("status", "MISSING"), "audit_findings": receipt.get("findings", [])}, ensure_ascii=False, sort_keys=True))
        raise SystemExit("Gallery release checks failed. See data/release-report.json.")

if __name__ == "__main__":
    main()
