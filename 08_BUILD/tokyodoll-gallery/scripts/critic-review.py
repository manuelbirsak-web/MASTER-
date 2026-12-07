from __future__ import annotations
import base64, hashlib, json, re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse, urlunparse

APP=Path(__file__).resolve().parents[1]
DATA=APP/"data"; PUBLIC=APP/"public"/"data"; OUT=DATA/"critic-review.json"
EXPECTED={"vipergirls-glasha-a-002":100,"vipergirls-ziliya-c-002":200,"vipergirls-mila-a-002":121,"vipergirls-aksana-k-007":7,"vipergirls-adriana-c-012":4}
MISSING={"tokyodoll-official-04277","tokyodoll-official-04275","tokyodoll-official-04272","tokyodoll-official-04271"}

def load(p): return json.loads(p.read_text(encoding="utf-8"))
def valid_https(value,host=None,prefix=None):
    try:
        u=urlparse(value or "")
        return u.scheme=="https" and bool(u.hostname) and (host is None or u.hostname.lower()==host.lower()) and (prefix is None or u.path.startswith(prefix))
    except Exception: return False
def model_key(value):
    s=str(value or "").strip()
    s=re.sub(r"^\(\d{2}-\d{2}-\d{4}\)\s*","",s)
    s=re.sub(r"^Originally Posted by [^\s]+\s+","",s,flags=re.I)
    s=re.sub(r"^tokyodoll(?:\.?tv)?\s*-?\s*","",s,flags=re.I)
    return re.sub(r"\s+"," ",s).casefold().strip()

def normalized_http_url(value):
    try:
        u=urlparse(str(value or ""))
        if u.scheme.lower() not in {"https","http"} or not u.netloc: return None
        path=u.path or "/"
        return urlunparse((u.scheme.lower(),u.netloc.lower(),path,u.params,u.query,""))
    except Exception: return None

def main():
    raw=load(DATA/"catalog.json"); report=load(DATA/"dedupe-report.json"); release_scope=load(DATA/"release-scope.json")
    approvals=load(DATA/"review-approvals.json"); official=load(DATA/"official-updates.json")
    viper=load(DATA/"vipergirls-sets.json"); full=load(DATA/"vipergirls-fullsets.json"); public_full=load(DATA/"public-fullsets.json"); replacements=load(DATA/"source-replacements.json")
    registry=load(APP/"crawler"/"source-registry.json")
    manifest=load(PUBLIC/"catalog.json"); index=load(PUBLIC/"set-index.json")
    findings=[]; checks=[]
    def check(code,ok,actual,expected):
        checks.append({"check":code,"status":"PASS" if ok else "FAIL","actual":actual,"expected":expected})
        if not ok: findings.append(f"{code}: expected {expected}; observed {actual}")

    raw_items=raw.get("items",[]); thread_ids={"vipergirls-tokyodoll-legacy","vipergirls-new-threads"}
    base_items=[x for x in raw_items if x.get("sourceId") not in thread_ids]
    thread_items=[x for x in raw_items if x.get("sourceId") in thread_ids]
    raw_ids=[x.get("id") for x in base_items]
    check("canonical-records",len(base_items)==81826 and None not in raw_ids and len(set(raw_ids))==len(raw_ids),
          {"original_records":len(base_items),"total_records":len(raw_items),"unique_original_ids":len(set(raw_ids))},"81,826 unique original canonical records retained")
    sets=[x for x in base_items if x.get("sourceClassification") not in {"non-target","model-only-collection"}]
    coll=[x for x in base_items if x.get("sourceClassification")=="model-only-collection"]
    non=[x for x in base_items if x.get("sourceClassification")=="non-target"]
    approved=approvals.get("approvedIds",[])
    check("classification-and-approvals",len(sets)==80475 and len(coll)==210 and len(non)==1141 and set(approved)=={x.get("id") for x in sets} and len(approved)==len(set(approved)),
          {"sets":len(sets),"collections":len(coll),"non_target":len(non),"approvals":len(approved)},"80,475 sets; 210 collection; 1,141 non-target; exact approval register")
    zero=("unresolvedReviewCount","metadataConflictCount","exactDuplicateCount","ambiguousSameUrlCount","sourcePostMetadataMissingCount")
    check("dedupe-report",all(report.get(k)==0 for k in zero),{k:report.get(k) for k in zero},"all exception counters zero")
    meta_files=sorted(DATA.glob("source-post-metadata-*.json")); meta=[]
    for p in meta_files: meta.extend(load(p).get("posts",[]))
    post_ids=[str(x.get("postId")) for x in meta if x.get("postId")]
    check("source-post-metadata",len(meta_files)==4 and len(meta)==585 and len(set(post_ids))==585 and report.get("sourcePostMetadataMissingCount")==0,
          {"files":len(meta_files),"posts":len(meta),"unique":len(set(post_ids))},"four files, 585 unique posts, none missing")

    oi=official.get("items",[]); oids={x.get("id") for x in oi}
    official_ok=len(oi)==45 and len(oids)==45 and all(
        x.get("model") and x.get("set") and x.get("catalogKind")=="official-source-link"
        and x.get("originalKind")=="official-sample-page"
        and "ageProvenanceStatus" not in x and "ageProvenanceUrl" not in x
        and valid_https(x.get("originalUrl"),"www.tokyodoll.tv","/sample_")
        and (x.get("thumbnailUrl") is None or valid_https(x.get("thumbnailUrl"),"www.tokyodoll.tv","/sample/"))
        and str(x.get("publishedAt",""))<="2026-12-06" for x in oi)
    check("official-updates",official_ok,{"count":len(oi),"valid":official_ok},"45 unique official photo references, valid publisher URLs, no future dates")

    vi=viper.get("items",[])
    viper_ok=viper.get("metadataOnly") is True and len(vi)==124 and all(
        x.get("thumbnailUrl") is None and valid_https(x.get("sourcePost") or x.get("url") or x.get("sourceUrl"),"vipergirls.to") for x in vi)
    check("viper-metadata",viper_ok,{"count":len(vi),"metadataOnly":viper.get("metadataOnly")},"124 metadata-only source references")

    fi=full.get("items",[]); public_items=public_full.get("items",[]); replacement_items=replacements.get("replacements",[]); superseded_items=replacements.get("superseded",[]); set_evidence=replacements.get("setEvidence",[]); counts={}
    for x in fi: counts[x.get("sourceId","")]=counts.get(x.get("sourceId",""),0)+1
    full_ok=full.get("schemaVersion")==1 and full.get("kind")=="vipergirls-fullsets" and len(fi)==432 and counts==EXPECTED
    for x in fi:
        th=urlparse(x.get("sourceThread","")); po=urlparse(x.get("sourcePost",""))
        im=urlparse(x.get("originalUrl","")); tn=urlparse(x.get("thumbnailUrl",""))
        thumb=(tn.scheme=="https" and ((re.fullmatch(r"t\d+\.pixhost\.cc",tn.hostname or "",re.I) and tn.path.startswith("/thumbs/")) or (tn.hostname=="image.imx.to" and tn.path.startswith("/u/"))))
        orig=(im.scheme=="https" and ((im.hostname=="pixhost.cc" and im.path.startswith("/show/")) or (re.fullmatch(r"img\d+\.pixhost\.cc",im.hostname or "",re.I) and im.path.startswith("/images/")) or (im.hostname=="imx.to" and im.path.startswith("/i/"))))
        full_ok=full_ok and th.scheme=="https" and th.hostname=="vipergirls.to" and po.scheme=="https" and po.hostname=="vipergirls.to" and thumb and orig and x.get("model") and x.get("set") and x.get("postId") and x.get("sourceHost")==im.hostname
    check("five-fullset-expansions",full_ok,{"count":len(fi),"by_source":counts,"valid":full_ok},{"count":432,"by_source":EXPECTED,"expected":"432 image references from five exact owner-approved posts"})
    groups=index.get("groups",[])
    public_expected={"public-kitty-kats-glafira-e-014b":110}
    public_counts={}
    for x in public_items: public_counts[x.get("sourceId","")]=public_counts.get(x.get("sourceId",""),0)+1
    public_sources={x.get("id"):x for x in registry.get("sources",[]) if x.get("id") in public_expected}
    public_indices={sid:{x.get("imageIndex") for x in public_items if x.get("sourceId")==sid} for sid in public_expected}
    public_valid=True
    for x in public_items:
        th=urlparse(x.get("sourceThread","")); po=urlparse(x.get("sourcePost",""))
        im=urlparse(x.get("originalUrl","")); tn=urlparse(x.get("thumbnailUrl",""))
        thumb=(tn.scheme=="https" and re.fullmatch(r"img\d+\.imagetwist\.com",tn.hostname or "",re.I) and tn.path.startswith("/th/"))
        orig=(im.scheme=="https" and im.hostname=="imagetwist.com" and re.fullmatch(r"/[a-z0-9]+/[^/]+\.(?:jpe?g|png|webp)",im.path,re.I))
        public_valid=public_valid and th.scheme=="https" and th.hostname=="kitty-kats.net" and po.scheme=="https" and po.hostname=="kitty-kats.net" and po.path==th.path and po.fragment=="post-"+str(x.get("postId")) and thumb and orig and x.get("sourceHost")==im.hostname and x.get("completeSet") is True and x.get("catalogKind")=="fullset-image"
    public_ok=(public_full.get("schemaVersion")==1 and public_full.get("kind")=="public-fullsets" and len(public_items)==110 and public_counts==public_expected
      and set(public_sources)==set(public_expected) and all(public_sources[sid].get("enabled") is True and public_sources[sid].get("status")=="approved" and public_sources[sid].get("userApproved") is True for sid in public_expected)
      and all(len(public_indices[sid])==count and public_indices[sid]==set(range(1,count+1)) for sid,count in public_expected.items()) and public_valid)
    check("public-fullset-expansion",public_ok,{"images":len(public_items),"by_source":public_counts,"valid":public_valid},"110 complete image references for missing Glafira E Set 014B")
    replacement_expected={"public-girlsreleased-yana-k-003":140,"public-girlsreleased-yana-k-004":150}
    replacement_counts={}
    for x in replacement_items: replacement_counts[x.get("sourceId","")]=replacement_counts.get(x.get("sourceId",""),0)+1
    raw_by_id={x.get("id"):x for x in raw_items}
    replacement_sources={x.get("id"):x for x in registry.get("sources",[]) if x.get("id") in {"public-girlsreleased-yana-k-003","public-girlsreleased-yana-k-004","public-girlsreleased-yana-k-005"}}
    replacements_valid=(len(replacement_items)==290 and replacement_counts==replacement_expected and len({x.get("targetId") for x in replacement_items})==290
      and all(x.get("targetId") in raw_by_id and raw_by_id[x.get("targetId")].get("model")==x.get("model")
        and raw_by_id[x.get("targetId")].get("set")==x.get("set") and str(raw_by_id[x.get("targetId")].get("postId"))==str(x.get("targetPostId"))
        and raw_by_id[x.get("targetId")].get("sourceHost")=="viper.click" and x.get("originalUrl","").startswith("https://pixhost.cc/show/")
        and x.get("thumbnailUrl","").startswith("https://t3.pixhost.cc/thumbs/") for x in replacement_items))
    superseded_valid=(len(superseded_items)==101 and len({x.get("targetId") for x in superseded_items})==101
      and all(x.get("targetId") in raw_by_id and raw_by_id[x.get("targetId")].get("model")=="Yana K"
        and raw_by_id[x.get("targetId")].get("set")=="005" and str(raw_by_id[x.get("targetId")].get("postId"))=="20738213"
        and raw_by_id[x.get("targetId")].get("sourceHost")=="viper.click" for x in superseded_items))
    evidence_valid=(len(set_evidence)==1 and set_evidence[0].get("model")=="Yana K" and set_evidence[0].get("set")=="005"
      and set_evidence[0].get("declaredPhotoCount")==100 and set_evidence[0].get("targetImageCount")==100 and set_evidence[0].get("targetPostId")=="24746065")
    expected_gallery={("Yana K","003"):140,("Yana K","004"):150,("Yana K","005"):100,("Glafira E","014B"):110}
    group_map={(x.get("model"),x.get("set")):x for x in groups}
    gallery_valid=all(group_map.get(key,{}).get("count")==count and group_map.get(key,{}).get("availableCount")==count and group_map.get(key,{}).get("completeness")=="complete" for key,count in expected_gallery.items())
    replacement_registry_valid=set(replacement_sources)=={"public-girlsreleased-yana-k-003","public-girlsreleased-yana-k-004","public-girlsreleased-yana-k-005"} and all(
      replacement_sources[sid].get("enabled") is True and replacement_sources[sid].get("status")=="approved" and replacement_sources[sid].get("userApproved") is True
      and replacement_sources[sid].get("ingestionMode")=="public-gallery-replacement" for sid in replacement_sources)
    replacement_ok=replacements_valid and superseded_valid and evidence_valid and gallery_valid and replacement_registry_valid and manifest.get("sourceReplacementCount")==290 and manifest.get("supersededSourceRecordCount")==101
    check("source-replacement-integrity",replacement_ok,{"replacements":len(replacement_items),"by_source":replacement_counts,"superseded":len(superseded_items),"gallery":{str(k):v for k,v in expected_gallery.items()},"valid":replacement_ok},"290 verified image-source replacements, 101 superseded duplicate-source records, and four complete sets")
    thread_sources={x.get("id"):x for x in registry.get("sources",[]) if x.get("id") in thread_ids}
    expected_pages={"vipergirls-tokyodoll-legacy":13,"vipergirls-new-threads":5}
    thread_checks={}; thread_ok=True
    for sid,page_count in expected_pages.items():
        cp_path=DATA/"checkpoints"/(sid+".json")
        cp=load(cp_path) if cp_path.exists() else {}
        rows=[x for x in thread_items if x.get("sourceId")==sid]
        pages=sorted({int(x.get("sourcePage",0)) for x in rows})
        source=thread_sources.get(sid,{})
        expected_url=source.get("origin")
        empty_pages=cp.get("emptyPhotoPages",[])
        conditions={"checkpoint_source_id":cp.get("sourceId")==sid,"checkpoint_thread":cp.get("sourceThread")==expected_url,"checkpoint_pages":cp.get("completedPages")==list(range(1,page_count+1)),"not_stopped":cp.get("stopped") is False,"has_items":len(rows)>0,"item_pages_in_range":set(pages).issubset(set(range(1,page_count+1))),"all_pages_accounted":set(pages).union(set(empty_pages))==set(range(1,page_count+1)),"no_page_overlap":not set(pages).intersection(set(empty_pages)),"item_identity":all(x.get("model") and x.get("set") for x in rows),"source_thread_match":all(x.get("sourceThread")==expected_url for x in rows),"original_urls_https":all(valid_https(x.get("originalUrl")) for x in rows),"unique_ids":len({x.get("id") for x in rows})==len(rows)}
        ok=all(conditions.values())
        thread_ok=thread_ok and ok
        thread_checks[sid]={"items":len(rows),"pages":pages,"expected_pages":page_count,"checkpoint":cp.get("completedPages"),"empty_photo_pages":empty_pages,"conditions":conditions,"passed":ok}
    check("collection-thread-expansion",thread_ok,thread_checks,"Both exact public collection threads fully crawled with model/set identity and completed page checkpoints")
    baseline=load(DATA/"baseline-set-index.json")
    expansion_report=load(DATA/"collection-expansion-report.json")
    def norm_model(value):
        import unicodedata
        text=unicodedata.normalize("NFKC",str(value or "")).strip()
        text=re.sub(r"^\(\d{2}-\d{2}-\d{4}\)\s*","",text)
        text=re.sub(r"^\d{4}-\d{2}-\d{2}\s*","",text)
        text=re.sub(r"^\d{2}-\d{2}-\d{4}\s*","",text)
        text=re.sub(r"^Originally Posted by [^\s]+\s+","",text,flags=re.I)
        text=re.sub(r"^tokyodoll(?:\.?tv)?\s*-?\s*","",text,flags=re.I)
        return re.sub(r"\s+"," ",text).casefold()
    def aggregate_groups(rows):
        result={}
        for item in rows:
            model=norm_model(item.get("model")); set_name=str(item.get("set") or "").strip().upper()
            if not model or not set_name: continue
            key=json.dumps([model,set_name],ensure_ascii=False)
            result.setdefault(key,{"model":model,"set":set_name,"count":0})
            result[key]["count"]+=int(item.get("count") or 0)
        return result
    before_groups=aggregate_groups(baseline.get("groups",[]))
    after_groups=aggregate_groups(index.get("groups",[]))
    before_group_count=int(baseline.get("normalizedGroupCount",len(before_groups)))
    before_one=baseline.get("onePhotoSets") if isinstance(baseline.get("onePhotoSets"),list) else [x for x in before_groups.values() if x["count"]==1]
    deferred=release_scope.get("deferredSets",[]); removed_sets=release_scope.get("removedSets",[])
    excluded_keys={(norm_model(x.get("model")),str(x.get("set") or "").strip().upper()) for x in deferred+removed_sets}
    eligible_one=[x for x in before_one if (norm_model(x.get("model")),str(x.get("set") or "").strip().upper()) not in excluded_keys]
    expanded_one=[]
    for item in eligible_one:
        model=norm_model(item.get("model")); set_name=str(item.get("set") or "").strip().upper()
        key=json.dumps([model,set_name],ensure_ascii=False)
        if model and set_name and after_groups.get(key,{}).get("count",0)>1:
            expanded_one.append(item)
    new_groups=[x for key,x in after_groups.items() if key not in before_groups and x["count"]>0] if baseline.get("groups") else []
    before_models={norm_model(x) for x in baseline.get("models",[])}
    after_models={norm_model(x) for x in index.get("models",[])}
    new_models=after_models-before_models
    added_photos=sum(x["count"] for x in after_groups.values())-int(baseline.get("photoCount",sum(x["count"] for x in before_groups.values())))
    thread_total=sum(expansion_report.get("threadItemsBySource",{}).values())
    scope_ok=(release_scope.get("schemaVersion")==1 and release_scope.get("kind")=="gallery-release-scope"
      and release_scope.get("baseline",{}).get("onePhotoSets")==86 and release_scope.get("release",{}).get("mode")=="partial"
      and release_scope.get("release",{}).get("expandedOnePhotoSetsRequired")==56 and len(deferred)==29 and len(removed_sets)==1
      and len(excluded_keys)==30 and not any((x.get("model"),str(x.get("set") or "").strip().upper()) in excluded_keys for x in after_groups.values())
      and (norm_model(removed_sets[0].get("model")),str(removed_sets[0].get("set") or "").strip().upper())==("adriana c","VIP 014A"))
    expansion_ok=(scope_ok and before_group_count==613 and len(eligible_one)==56 and len(expanded_one)==56
      and added_photos>=13000 and thread_total>=13000 and expansion_report.get("expandedOnePhotoSetCount")==len(expanded_one)
      and expansion_report.get("deferredOnePhotoSetCount")==29 and expansion_report.get("removedOnePhotoSetCount")==1
      and expansion_report.get("newSetGroupCount")==len(new_groups) and expansion_report.get("addedPhotoCount")==added_photos)
    check("one-photo-set-expansion",expansion_ok,{"baseline_groups":before_group_count,"baseline_one_photo":len(before_one),"eligible_one_photo":len(eligible_one),"expanded_one_photo":len(expanded_one),"deferred":len(deferred),"removed":len(removed_sets),"scope_valid":scope_ok,"new_groups":len(new_groups),"new_models":len(new_models),"added_photos":added_photos,"thread_items":thread_total},"Independent comparison proves all 56 eligible sets expanded; 29 explicitly deferred and one explicitly removed with baseline preserved")
    active=[x for x in registry.get("sources",[]) if x.get("enabled") is True]
    active_posts=[x for x in active if x.get("targetPostId")]
    active_threads=[x for x in active if x.get("threadPath") and x.get("id") in thread_ids]
    active_public=[x for x in active if x.get("ingestionMode") in {"public-gallery-reference-import","public-gallery-replacement"}]
    active_ids={x.get("id") for x in active_posts}
    removed={"ageVerification","robotsPolicy","accessMode","termsReview","indexingPolicy","embedPolicy"}
    thread_ids={"vipergirls-tokyodoll-legacy","vipergirls-new-threads"}
    registry_ok=len(active_posts)==5 and active_ids==set(EXPECTED) and len(active_threads)==2 and {x.get("id") for x in active_threads}==thread_ids and len(active_public)==4 and {x.get("id") for x in active_public}=={"public-kitty-kats-glafira-e-014b","public-girlsreleased-yana-k-003","public-girlsreleased-yana-k-004","public-girlsreleased-yana-k-005"} and "approvalRequirements" not in registry and all(x.get("status")=="approved" and x.get("userApproved") is True and x.get("targetPostId") and x.get("targetModel") and x.get("targetSet") and not (removed & set(x)) for x in active_posts) and all(x.get("status")=="approved" and x.get("userApproved") is True and x.get("threadPath","").startswith("/threads/") and x.get("requireIdentity") is True and not (removed & set(x)) for x in active_threads)
    check("owner-source-scope",registry_ok,{"post_sources":sorted(active_ids),"thread_sources":sorted(x.get("id") for x in active_threads)},"five owner-approved exact post/model/set sources and two exact owner-approved collection threads; rejected policy gates absent")

    page_files=manifest.get("pageFiles",[]); published=[]; errors=[]
    for rel in page_files:
        p=(PUBLIC/rel).resolve()
        if not p.is_relative_to(PUBLIC.resolve()) or not p.is_file(): errors.append(str(rel)); continue
        chunk=load(p)
        if not isinstance(chunk.get("items"),list) or not chunk["items"]: errors.append(str(rel)); continue
        published.extend(chunk["items"])
    pids={x.get("id") for x in published if x.get("id")}|{d.get("id") for x in published for d in x.get("duplicateRecords",[]) if d.get("id")}
    image_validation_path=DATA/"image-link-validation.json"
    image_validation=load(image_validation_path) if image_validation_path.exists() else {}
    validation_urls=set(); invalid_image_urls=[]
    for item in published:
        thumb=item.get("thumbnailUrl"); original=item.get("originalUrl")
        kind=item.get("originalKind"); catalog_kind=item.get("catalogKind")
        forum_ui=bool(re.search(r"(?:^|/)(?:viewpost-right\.png|showthread\.php)(?:[?#].*)?$",str(thumb or ""),re.I) or re.search(r"showthread\.php",str(original or ""),re.I))
        photo=(kind in {"direct-image","image-viewer"} and thumb and original and not forum_ui)
        official_preview=(catalog_kind=="official-source-link" and thumb and original)
        if not photo and not official_preview: continue
        for value in (thumb,original):
            normalized=normalized_http_url(value)
            if normalized: validation_urls.add(normalized)
            else: invalid_image_urls.append(str(value))
    sorted_validation_urls=sorted(validation_urls)
    validation_fingerprint=hashlib.sha256("\n".join(sorted_validation_urls).encode("utf-8")).hexdigest()
    try: validation_bitmap=base64.b64decode(image_validation.get("statusBitmap",""),validate=True)
    except Exception: validation_bitmap=b""
    validation_checked=sum(1 for code in validation_bitmap if code>0)
    validation_fresh=False
    try:
        checked_at=datetime.fromisoformat(str(image_validation.get("checkedAt","")).replace("Z","+00:00"))
        if checked_at.tzinfo is None: checked_at=checked_at.replace(tzinfo=timezone.utc)
        validation_age=(datetime.now(timezone.utc)-checked_at).total_seconds()/3600
        validation_fresh=0<=validation_age<=24
    except Exception: validation_age=None
    validation_codes=["unverified","available","broken","blocked","wrong-content-type","network-error","unsupported-method"]
    validation_counts={name:sum(1 for code in validation_bitmap if code==i) for i,name in enumerate(validation_codes)}
    validation_failures=[{"url":sorted_validation_urls[i],"status":validation_codes[code] if code<len(validation_codes) else "unknown"} for i,code in enumerate(validation_bitmap) if code!=1 and i<len(sorted_validation_urls)][:20]
    validation_ok=(image_validation.get("schemaVersion")==1 and image_validation.get("kind")=="image-link-validation"
        and image_validation.get("catalogFingerprint")==validation_fingerprint
        and image_validation.get("uniqueUrlCount")==len(sorted_validation_urls)
        and image_validation.get("checkedUrlCount")==len(sorted_validation_urls)
        and image_validation.get("coverageComplete") is True
        and len(validation_bitmap)==len(sorted_validation_urls)
        and all(code==1 for code in validation_bitmap)
        and validation_fresh and not invalid_image_urls)
    check("live-image-link-validation",validation_ok,
        {"unique_urls":len(sorted_validation_urls),"checked_urls":validation_checked,"status_counts":validation_counts,
         "coverage_complete":image_validation.get("coverageComplete"),"fresh_within_24h":validation_fresh,
         "invalid_url_count":len(invalid_image_urls),"failure_examples":validation_failures},
        "Complete, fresh (<24h) audit of every unique thumbnail, original image and official source page; all HTTPS and available; no broken, blocked, unverified or challenge responses")

    groups=index.get("groups",[])
    check("catalog-build",manifest.get("itemCount")==len(published) and manifest.get("itemCount")>=82397 and len(page_files)>=61 and not errors and len(groups)>=586 and len(index.get("models",[]))>=95 and index.get("unclassifiedCount")==1351 and index.get("collectionOnlyCount")==210 and index.get("nonTargetCount")==1141 and index.get("unclassifiedCount")==index.get("collectionOnlyCount")+index.get("nonTargetCount"),
          {"items":len(published),"manifest":manifest.get("itemCount"),"chunks":len(page_files),"groups":len(groups),"models":len(index.get("models",[])),"unclassified":index.get("unclassifiedCount"),"errors":errors[:5]},
          "Original catalog retained, thread additions published, 210 collection-only and 1,141 non-target archive records explicitly counted outside the model/set gallery")
    required=oids|{x.get("id") for x in vi}|{x.get("id") for x in fi}|{x.get("id") for x in public_items}|MISSING|{x.get("id") for x in thread_items}
    check("all-source-additions-published",required.issubset(pids),{"required":len(required),"published":len(required&pids),"missing":sorted(required-pids)[:20]},"all official, metadata and fullset records present in public chunks")
    og=[x for x in groups if x.get("hasOfficialUpdate")]
    complete=sum(x.get("completeness")=="complete" for x in og)
    partial=sum(x.get("completeness")=="partial" for x in og)
    preview=sum(x.get("completeness")=="preview" for x in og)
    missing=sum(x.get("completeness")=="missing" for x in og)
    check("official-completeness",len(og)==44 and complete>=38 and partial<=1 and preview<=2 and missing<=3 and complete+partial+preview+missing==len(og),
          {"official_sets":len(og),"complete":complete,"partial":partial,"preview_only":preview,"missing":missing},"44 official sets; maintain or improve the measured baseline of 38 complete, 1 partial, 2 preview-only, 3 missing")
    seen=set(); dup=[]
    for x in published:
        if x.get("originalKind") not in {"direct-image","image-viewer"}: continue
        u=urlparse(x.get("originalUrl",""))
        if not u.scheme or not u.netloc: continue
        key=((model_key(x.get("model")),str(x.get("set") or "").casefold()),urlunparse(u._replace(fragment="")))
        if key in seen: dup.append(x.get("id"))
        else: seen.add(key)
    check("image-deduplication",not dup,{"duplicates":len(dup),"examples":dup[:10]},"zero duplicate original URLs within normalized model/set")
    non_json=[str(p.relative_to(PUBLIC)) for p in PUBLIC.rglob("*") if p.is_file() and p.suffix.lower()!=".json"]
    check("no-media-copying",not non_json,non_json[:10],"public data contains links/metadata only; no copied media files")
    cli=(APP/"crawler"/"cli.js").read_text(encoding="utf-8"); parser=(APP/"crawler"/"parser.js").read_text(encoding="utf-8")
    check("no-bypass-and-no-robots-gate","detectChallenge" in cli and "detectChallenge" in parser and "robots.txt" not in cli and not (APP/"crawler"/"robots-policy.js").exists(),
          "challenge detection retained; robots preflight removed","auth/CAPTCHA/rate limits stop ingestion; no robots.txt admission gate")

    result={"schema":"MASTER-CRITIC-RECEIPT-v1","reviewer":"MASTER-CRITIC-INDEPENDENT-AUDIT-v1",
      "independence_basis":"Separate Python subprocess; independently reads canonical data, source registry, built catalog chunks and manifest; imports neither catalog builder nor MASTER Validator; receipt is SHA-256 bound.",
      "status":"PASS" if not findings else "FAIL","checks":checks,"findings":findings,
      "evidence":{"raw_catalog_sha256":hashlib.sha256((DATA/"catalog.json").read_bytes()).hexdigest(),
      "official_updates_sha256":hashlib.sha256((DATA/"official-updates.json").read_bytes()).hexdigest(),
      "fullsets_sha256":hashlib.sha256((DATA/"vipergirls-fullsets.json").read_bytes()).hexdigest(),
      "public_fullsets_sha256":hashlib.sha256((DATA/"public-fullsets.json").read_bytes()).hexdigest(),
      "source_replacements_sha256":hashlib.sha256((DATA/"source-replacements.json").read_bytes()).hexdigest(),
       "image_link_validation_sha256":hashlib.sha256((DATA/"image-link-validation.json").read_bytes()).hexdigest(),
      "manifest_sha256":hashlib.sha256((PUBLIC/"catalog.json").read_bytes()).hexdigest(),
      "set_index_sha256":hashlib.sha256((PUBLIC/"set-index.json").read_bytes()).hexdigest()}}
    OUT.write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print(json.dumps({"critic_status":result["status"],"checks":len(checks),"passed":sum(x["status"]=="PASS" for x in checks),"failed":len(findings),"findings":findings,"failed_checks":[x for x in checks if x["status"]=="FAIL"],"receipt":str(OUT)},indent=2))
    if findings: raise SystemExit(1)

if __name__=="__main__": main()
