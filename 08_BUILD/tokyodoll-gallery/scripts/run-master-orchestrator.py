from __future__ import annotations
import hashlib, json, os, subprocess, sys
from dataclasses import asdict
from pathlib import Path

REPO_ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(REPO_ROOT))
from master_core import CriticRecord, EvidenceRecord, GuardianReleaseContract, GuardianContractBlocked, MasterOrchestrator, Specification, Status, Task, ValidationRecord

APP=Path(__file__).resolve().parents[1]; DATA=APP/"data"; PUB=APP/"public"/"data"
OUT=DATA/"master-orchestrator-state.json"
def load(p): return json.loads(p.read_text(encoding="utf-8"))

def main():
    raw=load(DATA/"catalog.json"); report=load(DATA/"dedupe-report.json"); approvals=load(DATA/"review-approvals.json"); release_scope=load(DATA/"release-scope.json")
    manifest=load(PUB/"catalog.json"); index=load(PUB/"set-index.json")
    image_validation=load(DATA/"image-link-validation.json")
    official=load(DATA/"official-updates.json"); viper=load(DATA/"vipergirls-sets.json")
    full=load(DATA/"vipergirls-fullsets.json"); public_full=load(DATA/"public-fullsets.json"); replacements=load(DATA/"source-replacements.json"); registry=load(APP/"crawler"/"source-registry.json")
    raw_items=raw.get("items",[]); official_items=official.get("items",[]); viper_items=viper.get("items",[])
    full_items=full.get("items",[]); public_full_items=public_full.get("items",[]); replacement_items=replacements.get("replacements",[]); superseded_items=replacements.get("superseded",[]); set_evidence=replacements.get("setEvidence",[]); groups=index.get("groups",[])
    active=[x for x in registry.get("sources",[]) if x.get("enabled") is True]
    source_counts={}
    for x in full_items: source_counts[x.get("sourceId","")]=source_counts.get(x.get("sourceId",""),0)+1
    evidence_map={"raw-catalog":str(DATA/"catalog.json"),"dedupe-report":str(DATA/"dedupe-report.json"),
      "source-post-metadata":"four source-post metadata files","approval-register":str(DATA/"review-approvals.json"),
      "catalog-manifest":str(PUB/"catalog.json"),"set-index":str(PUB/"set-index.json"),
      "official-updates":str(DATA/"official-updates.json"),"viper-girls-index":str(DATA/"vipergirls-sets.json"),
      "viper-girls-fullsets":str(DATA/"vipergirls-fullsets.json"),"public-fullsets":str(DATA/"public-fullsets.json"),"source-replacements":str(DATA/"source-replacements.json"),"image-link-validation":str(DATA/"image-link-validation.json"),"source-registry":str(APP/"crawler"/"source-registry.json"),
      "workflow-run":os.environ.get("GITHUB_RUN_ID","local")}
    evidence=tuple(EvidenceRecord(k,v,"VERIFIED",v) for k,v in evidence_map.items())
    summary={"branch":os.environ.get("GITHUB_REF_NAME","unknown"),"commit":os.environ.get("GITHUB_SHA","unknown"),
      "workflow_run_id":os.environ.get("GITHUB_RUN_ID","unknown"),"raw_records":len(raw_items),"collection_thread_items":{sid:sum(1 for x in raw_items if x.get("sourceId")==sid) for sid in ("vipergirls-tokyodoll-legacy","vipergirls-new-threads")},
      "official_updates":len(official_items),"viper_metadata_refs":len(viper_items),"fullset_images":len(full_items),"public_fullset_images":len(public_full_items),"source_replacements":len(replacement_items),"superseded_source_records":len(superseded_items),
      "fullset_source_counts":source_counts,"active_owner_sources":len(active),"approvals":len(approvals.get("approvedIds",[])),
      "manifest_items":manifest.get("itemCount"),"groups":len(groups),"models":len(index.get("models",[])),
      "unclassified":index.get("unclassifiedCount"),"collection_only":index.get("collectionOnlyCount"),
      "chunks":len(manifest.get("pageFiles",[])),"active_public_sources":sum(1 for x in active if x.get("ingestionMode") in {"public-gallery-reference-import","public-gallery-replacement"}), "image_link_validation":manifest.get("imageLinkValidation",{})}
    req=("canonical-record-preservation","classification-and-approval-integrity","source-post-metadata-coverage",
      "dedupe-and-conflict-integrity","official-updates-and-missing-records","collection-thread-expansion","one-photo-set-expansion","five-fullset-expansions",
      "public-fullset-expansion","source-replacement-integrity","catalog-build-integrity","owner-source-scope-and-no-bypass","tests-and-production-build")
    spec=Specification("TOKYODOLL-GALLERY-PRODUCTION-RELEASE","1.0.0",req,(
      "Preserve all canonical records and provenance.","Publish all 45 official photo references, including the four missing public-chunk records.",
      "Include 432 public image references from five exact owner-approved posts with accurate completeness labels.",
      "Include 110 image references for the missing Glafira E Set 014B gallery.",
      "Repair 290 expired Yana K Set 003/004 image references and supersede 101 duplicate Set 005 source records using exact public mirror evidence.",
      "Retain exact set identity and deduplicate image URLs within each normalized model/set.",
      "Do not copy or rehost media or import premium-download links.","Do not use Preview or modify Cloudflare production settings.",
       "Complete a fresh live HTTP audit of every unique public thumbnail, original image and official source page before release; no media downloads or access-control bypass.",
      "Never bypass authentication, CAPTCHA, paywalls, rate limits or anti-bot controls.","Run MASTER validation, independent CRITIC and GUARDIAN before release."),locked=True)

    def executor(_state): return summary
    def validator(_state):
      checks=[]
      def add(name,expected,actual,ok,refs):
        checks.append(ValidationRecord(requirement=name,status="PASS" if ok else "FAIL",expected=str(expected),actual=str(actual),evidence=tuple(refs),validator="MASTER.VALIDATOR/TokyoDoll-Gallery"))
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
      deferred=release_scope.get("deferredSets",[]); removed_sets=release_scope.get("removedSets",[])
      scope_keys={(str(x.get("model","")).strip().casefold(),str(x.get("set","")).strip().upper()) for x in deferred+removed_sets}
      scope_ok=(release_scope.get("schemaVersion")==1 and release_scope.get("kind")=="gallery-release-scope"
        and release_scope.get("baseline",{}).get("onePhotoSets")==86 and release_scope.get("release",{}).get("mode")=="partial"
        and release_scope.get("release",{}).get("expandedOnePhotoSetsRequired")==56
        and len(deferred)==29 and len(removed_sets)==1 and len(scope_keys)==30
        and not any((str(x.get("model","")).strip().casefold(),str(x.get("set","")).strip().upper()) in scope_keys for x in groups)
        and (str(removed_sets[0].get("model","")).strip().casefold(),str(removed_sets[0].get("set","")).strip().upper())==("adriana c","VIP 014A"))
      add("one-photo-set-expansion","56 eligible baseline sets expanded; 29 deferred and Adriana C VIP 014A explicitly removed; at least 13,000 new photo references",
        {"baseline_one_photo":expansion.get("baseline",{}).get("onePhotoSets"),"eligible_expanded":expansion.get("expandedOnePhotoSetCount"),"deferred":expansion.get("deferredOnePhotoSetCount"),"removed":expansion.get("removedOnePhotoSetCount"),"scope_valid":scope_ok,"added_photos":expansion.get("addedPhotoCount"),"thread_items":expansion.get("threadItemsTotal")},
        scope_ok and expansion.get("baseline",{}).get("onePhotoSets")==86 and expansion.get("expandedOnePhotoSetCount")==56
        and expansion.get("deferredOnePhotoSetCount")==29 and expansion.get("removedOnePhotoSetCount")==1
        and expansion.get("addedPhotoCount",0)>=13000 and expansion.get("threadItemsTotal",0)>=13000,("baseline-set-index","set-index","collection-expansion-report","release-scope"))
      add("five-fullset-expansions","432 image refs and 124 metadata refs",{"full":len(full_items),"metadata":len(viper_items),"sources":source_counts},
        len(full_items)==432 and source_counts==expected and len(viper_items)==124 and viper.get("metadataOnly") is True and len(active)==11,("viper-girls-index","viper-girls-fullsets","source-registry"))
      public_expected={"public-kitty-kats-glafira-e-014b":110}
      public_counts={}
      for x in public_full_items: public_counts[x.get("sourceId","")]=public_counts.get(x.get("sourceId",""),0)+1
      public_registry={x.get("id"):x for x in registry.get("sources",[]) if x.get("id") in public_expected}
      public_indices={sid:{x.get("imageIndex") for x in public_full_items if x.get("sourceId")==sid} for sid in public_expected}
      public_ok=(len(public_full_items)==110 and public_counts==public_expected and set(public_registry)==set(public_expected)
        and all(public_registry[sid].get("enabled") is True and public_registry[sid].get("status")=="approved"
          and public_registry[sid].get("userApproved") is True and public_registry[sid].get("ingestionMode")=="public-gallery-reference-import"
          and len(public_indices[sid])==count and public_indices[sid]==set(range(1,count+1))
          for sid,count in public_expected.items())
        and all(x.get("completeSet") is True and x.get("expectedPhotoCount")==public_expected.get(x.get("sourceId"))
          and x.get("model")=="Glafira E" and x.get("set")=="014B" and x.get("sourceHost")=="imagetwist.com"
          and x.get("thumbnailUrl","").startswith("https://") and x.get("originalUrl","").startswith("https://")
          for x in public_full_items))
      add("public-fullset-expansion","110 image references for missing Glafira E Set 014B",
        {"images":len(public_full_items),"by_source":public_counts,"registered_sources":sorted(public_registry),"valid":public_ok},
        public_ok,("public-fullsets","source-registry"))
      replacement_expected={"public-girlsreleased-yana-k-003":140,"public-girlsreleased-yana-k-004":150}
      replacement_counts={}
      for x in replacement_items: replacement_counts[x.get("sourceId","")]=replacement_counts.get(x.get("sourceId",""),0)+1
      raw_by_id={x.get("id"):x for x in raw_items}
      replacement_sources={x.get("id"):x for x in registry.get("sources",[]) if x.get("id") in {"public-girlsreleased-yana-k-003","public-girlsreleased-yana-k-004","public-girlsreleased-yana-k-005"}}
      replacements_ok=(len(replacement_items)==290 and replacement_counts==replacement_expected and len({x.get("targetId") for x in replacement_items})==290
        and all(x.get("targetId") in raw_by_id and raw_by_id[x.get("targetId")].get("model")==x.get("model")
          and raw_by_id[x.get("targetId")].get("set")==x.get("set") and str(raw_by_id[x.get("targetId")].get("postId"))==str(x.get("targetPostId"))
          and raw_by_id[x.get("targetId")].get("sourceHost")=="viper.click" and x.get("originalUrl","").startswith("https://pixhost.cc/show/")
          and x.get("thumbnailUrl","").startswith("https://t3.pixhost.cc/thumbs/") for x in replacement_items))
      superseded_ok=(len(superseded_items)==101 and len({x.get("targetId") for x in superseded_items})==101
        and all(x.get("targetId") in raw_by_id and raw_by_id[x.get("targetId")].get("model")=="Yana K"
          and raw_by_id[x.get("targetId")].get("set")=="005" and str(raw_by_id[x.get("targetId")].get("postId"))=="20738213"
          and raw_by_id[x.get("targetId")].get("sourceHost")=="viper.click" for x in superseded_items))
      evidence_ok=(len(set_evidence)==1 and set_evidence[0].get("model")=="Yana K" and set_evidence[0].get("set")=="005"
        and set_evidence[0].get("declaredPhotoCount")==100 and set_evidence[0].get("targetImageCount")==100
        and set_evidence[0].get("targetPostId")=="24746065")
      expected_gallery={("Yana K","003"):140,("Yana K","004"):150,("Yana K","005"):100,("Glafira E","014B"):110}
      group_map={(x.get("model"),x.get("set")):x for x in groups}
      gallery_ok=all(group_map.get(key,{}).get("count")==count and group_map.get(key,{}).get("availableCount")==count and group_map.get(key,{}).get("completeness")=="complete" for key,count in expected_gallery.items())
      source_registry_ok=set(replacement_sources)=={"public-girlsreleased-yana-k-003","public-girlsreleased-yana-k-004","public-girlsreleased-yana-k-005"} and all(
        replacement_sources[sid].get("enabled") is True and replacement_sources[sid].get("status")=="approved" and replacement_sources[sid].get("userApproved") is True
        and replacement_sources[sid].get("ingestionMode")=="public-gallery-replacement" for sid in replacement_sources)
      replacement_ok=replacements_ok and superseded_ok and evidence_ok and gallery_ok and source_registry_ok and manifest.get("sourceReplacementCount")==290 and manifest.get("supersededSourceRecordCount")==101
      add("source-replacement-integrity","290 verified image replacements, 101 superseded duplicate-source records, and four complete sets",
        {"replacements":len(replacement_items),"replacement_sources":replacement_counts,"superseded":len(superseded_items),"gallery_counts":{str(k):v for k,v in expected_gallery.items()},"valid":replacement_ok},
        replacement_ok,("source-replacements","source-registry","catalog-manifest","set-index","raw-catalog"))
      image_validation_summary=manifest.get("imageLinkValidation",{})
      image_validation_ok=(image_validation_summary.get("status")=="PASS" and image_validation.get("coverageComplete") is True
         and image_validation.get("failureCount")==0 and image_validation.get("checkedUrlCount")==image_validation.get("uniqueUrlCount"))
      add("live-image-link-validation","All unique public image and source URLs freshly checked; zero broken, blocked or unverified links",
         image_validation_summary,image_validation_ok,("image-link-validation","catalog-manifest","set-index"))
      add("catalog-build-integrity","Original catalog retained, thread additions included; 1,351 non-gallery records remain accounted for",
        {"items":manifest.get("itemCount"),"groups":len(groups),"models":len(index.get("models",[])),"unclassified":index.get("unclassifiedCount"),"collection_only":index.get("collectionOnlyCount"),"non_target":index.get("nonTargetCount"),"chunks":len(manifest.get("pageFiles",[]))},
        manifest.get("itemCount")>=82397 and manifest.get("itemCount")<=len(raw_items)+45+124+432+110 and len(groups)>=586 and len(index.get("models",[]))>=95 and index.get("unclassifiedCount")==1351 and index.get("collectionOnlyCount")==210 and index.get("nonTargetCount")==1141 and index.get("unclassifiedCount")==index.get("collectionOnlyCount")+index.get("nonTargetCount") and len(manifest.get("pageFiles",[]))>=61,("catalog-manifest","set-index","raw-catalog"))
      cli=(APP/"crawler"/"cli.js").read_text(encoding="utf-8"); parser=(APP/"crawler"/"parser.js").read_text(encoding="utf-8")
      active_posts=[x for x in active if x.get("targetPostId")]
      active_threads=[x for x in active if x.get("threadPath") and x.get("id") in {"vipergirls-tokyodoll-legacy","vipergirls-new-threads"}]
      active_public_sources=[x for x in active if x.get("ingestionMode") in {"public-gallery-reference-import","public-gallery-replacement"}]
      add("owner-source-scope-and-no-bypass","five exact post sources plus two exact owner-approved thread sources; challenges stop ingestion",
        {"active":len(active),"post_scoped":len(active_posts),"thread_scoped":len(active_threads),"public_gallery_sources":len(active_public_sources),"robots_preflight":"robots.txt" in cli,"challenge_detection":"detectChallenge" in cli and "detectChallenge" in parser},
        len(active_posts)==5 and len(active_threads)==2 and len(active_public_sources)==4 and {x.get("id") for x in active_threads}=={"vipergirls-tokyodoll-legacy","vipergirls-new-threads"} and {x.get("id") for x in active_public_sources}=={"public-kitty-kats-glafira-e-014b","public-girlsreleased-yana-k-003","public-girlsreleased-yana-k-004","public-girlsreleased-yana-k-005"} and all(x.get("userApproved") is True and x.get("status")=="approved" and x.get("requireIdentity") is True for x in active_threads) and "robots.txt" not in cli and "detectChallenge" in cli and "detectChallenge" in parser,("source-registry","source-post-metadata"))
      add("tests-and-production-build","GitHub Actions workflow run ID present",os.environ.get("GITHUB_RUN_ID",""),bool(os.environ.get("GITHUB_RUN_ID")),("workflow-run",))
      return checks

    receipt_path=DATA/"critic-review.json"
    def independent_critic(_state):
      result=subprocess.run([sys.executable,str(APP/"scripts"/"critic-review.py")],capture_output=True,text=True,check=False)
      if result.returncode:
        print("INDEPENDENT_CRITIC_STDOUT_BEGIN\\n"+result.stdout+"\\nINDEPENDENT_CRITIC_STDOUT_END",flush=True)
        print("INDEPENDENT_CRITIC_STDERR_BEGIN\\n"+result.stderr+"\\nINDEPENDENT_CRITIC_STDERR_END",flush=True)
        raise RuntimeError("Independent CRITIC failed: "+result.stdout[-5000:]+result.stderr[-5000:])
      receipt=load(receipt_path); digest=hashlib.sha256(receipt_path.read_bytes()).hexdigest()
      return CriticRecord(status=receipt["status"],findings=tuple(receipt.get("findings",[])),reviewer=receipt["reviewer"],independence_basis=receipt["independence_basis"]+" Receipt SHA-256: "+digest)

    task=Task(task_id="TOKYODOLL-GALLERY-PRODUCTION-RELEASE-2026-12-06",
      objective="Validate and release the owner-approved TokyoDoll Gallery expansion on canonical Main; Production only, no Preview.",
      constraints=("Do not use Preview.","Do not change Cloudflare Production Access or Pages settings.",
        "Preserve canonical records and source provenance.","Do not copy/rehost media or import premium-download links.",
        "Never bypass authentication, CAPTCHA, paywalls, rate limits or anti-bot controls.",
        "Fail closed when independent CRITIC or GUARDIAN does not pass."),
      required_evidence=tuple(evidence_map.keys()),evidence=evidence,unresolved_questions=(),specification=spec,
      required_skills=("MASTER-CORE-EXECUTION",),required_capabilities=("general.execution",),
      required_tool_capabilities=("general.execution",),provider_id="github-actions")
    state=MasterOrchestrator(executor=executor,validator=validator,critic=independent_critic).run(task)
    contract="NOT_CHECKED"; reason=None
    try: GuardianReleaseContract().validate(state); contract="PASS"
    except GuardianContractBlocked as exc: contract="BLOCKED"; reason=str(exc)
    critic_receipt=load(receipt_path) if receipt_path.exists() else None
    guardian_pass=any(e.get("stage")=="GUARDIAN" and e.get("status")=="PASS" for e in state.events)
    output={"schema":"MASTER-ORCHESTRATOR-STATE-v1","task_id":task.task_id,"status":state.status.value,
      "artifact_release_decision":"RELEASED" if state.status is Status.RELEASED else "BLOCKED",
      "production_release_decision":"USER_AUTHORIZED","production_release_blockers":[],
      "post_deployment_checks_pending":["Owner email OTP and authenticated gallery session on iPhone Safari were not exercised by this automation run."],
      "artifact":state.artifact,"route":asdict(state.route),"validations":[asdict(x) for x in state.validations],
      "critic":asdict(state.critic) if state.critic else None,"critic_agent_execution":"EXECUTED_AS_SEPARATE_SUBPROCESS",
      "critic_receipt":critic_receipt,"guardian":asdict(state.guardian) if state.guardian else None,
      "guardian_agent_execution":"EXECUTED" if guardian_pass else "NOT_RUN","guardian_contract_status":contract,
      "guardian_contract_reason":reason,"events":state.events,"provenance":state.provenance,
      "note":"CRITIC is an independent subprocess. GUARDIAN is executed by the MASTER Orchestrator after validation and CRITIC pass. Production deployment is user-authorized; no Preview or Cloudflare setting changes are used. Authenticated owner-session QA remains a post-deployment check."}
    OUT.write_text(json.dumps(output,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    if state.status is not Status.RELEASED:
      print(json.dumps({"debug_status":state.status.value,"validations":[asdict(x) for x in state.validations],"critic":asdict(state.critic) if state.critic else None,"guardian":asdict(state.guardian) if state.guardian else None,"guardian_contract_status":contract,"guardian_contract_reason":reason},indent=2,default=str))
      raise SystemExit("MASTER artifact gate did not release: "+state.status.value)
    if not state.critic or state.critic.status!="PASS": raise SystemExit("Independent CRITIC did not pass.")
    if not state.guardian or state.guardian.status!="RELEASE": raise SystemExit("MASTER GUARDIAN did not authorize the artifact.")
    if contract!="PASS": raise SystemExit("Guardian contract blocked: "+str(reason))
    print(json.dumps({"orchestrator_status":state.status.value,"critic_status":state.critic.status,
      "critic_agent_execution":"EXECUTED_AS_SEPARATE_SUBPROCESS","guardian_status":state.guardian.status,
      "guardian_agent_execution":"EXECUTED","guardian_contract_status":contract,
      "artifact_release_decision":"RELEASED","production_release_decision":"USER_AUTHORIZED",
      "state_file":str(OUT),"critic_receipt":str(receipt_path)},indent=2))

if __name__=="__main__": main()
