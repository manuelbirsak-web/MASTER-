import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import ReviewQueue from "./ReviewQueue.jsx";
import { SOURCE_DIRECTORY } from "./source-directory.js";
import { collectionTypeFor } from "./collection-classification.js";
import { cleanModelName, expectedPhotoCount, isPhotoItem, setIdentityKey } from "./set-identity.js";
import { readPersonalLibrary, writePersonalLibrary, validateSourceLink } from "./personal-library.js";

const SOURCE_THREAD = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/";
const GROUP_PAGE_SIZE = 24;
const PHOTO_PAGE_SIZE = 60;

function usableThumbnailUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    // viper.click/expired/host is an expired proxy placeholder, not a usable image.
    return !(url.hostname === "viper.click" && url.pathname.startsWith("/expired/host/"));
  } catch {
    return false;
  }
}

async function fetchJson(url, label, signal) {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store", signal });
  if (!response.ok) throw new Error(label + " (HTTP " + response.status + ")");
  const type = response.headers.get("content-type") || "";
  if (!type.includes("json")) throw new Error(label + " returned non-JSON content");
  return response.json();
}

function uniqueSorted(values) {
  // Callers may provide Set instances while building the compact catalogue.
  return [...new Set(Array.from(values || []).filter(Boolean))].sort((a,b) => a.localeCompare(b, "nl"));
}
function itemMatches(item, query) {
  const needle = query.trim().toLocaleLowerCase("nl-NL");
  if (!needle) return true;
  return [cleanModelName(item.model), item.set, item.label, item.id, item.postId, item.sourcePost].join(" ").toLocaleLowerCase("nl-NL").includes(needle);
}
function groupKey(model, setName) {
  return setIdentityKey({ model, set: setName });
}
function sourceNameForId(id) {
  if (id === "girlsreleased-tokyodoll") return "GirlsReleased";
  if (id === "tokyodoll-official-updates") return "TOKYODOLL";
  if (id === "vipergirls-tokyodoll-legacy") return "ViperGirls · archiefthread";
  if (id === "vipergirls-new-threads") return "ViperGirls · extra threads";
  if (String(id || "").startsWith("vipergirls-")) return "ViperGirls";
  return id || "Archief";
}

async function loadAllPhotos(manifest, signal, onProgress = () => {}) {
  const files = Array.isArray(manifest.pageFiles) ? manifest.pageFiles : [];
  const photos = [];
  let next = 0;
  let completed = 0;
  const worker = async () => {
    while (true) {
      if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
      const index = next++;
      if (index >= files.length) return;
      const file = String(files[index]).replace(/^\/+/, "");
      if (file.includes("..")) throw new Error("Ongeldig cataloguspad: " + file);
      const chunk = await fetchJson(new URL("/data/" + file, window.location.origin), "Cataloguspagina " + file, signal);
      if (!Array.isArray(chunk.items)) throw new Error("Cataloguspagina bevat geen items: " + file);
      for (const item of chunk.items) {
        if (!isPhotoItem(item) || item.metadataConflict || item.extractionStatus === "needs-review") continue;
        const sourceIds = [...new Set([item.sourceId, ...(item.duplicateRecords || []).map(record => record.sourceId)].filter(Boolean))];
        photos.push({
          id: item.id,
          model: cleanModelName(item.model),
          set: String(item.set || ""),
          setKey: setIdentityKey(item),
          sourcePage: Number(item.sourcePage) || 0,
          sourceIds,
          thumbnailUrl: item.thumbnailUrl,
          originalUrl: item.originalUrl,
          originalKind: item.originalKind,
          label: item.label || "",
          sourcePost: item.sourcePost || "",
          postId: item.postId || "",
          galleryAdditionKind: item.galleryAdditionKind || null
        });
      }
      completed++;
      onProgress(completed, files.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(5, files.length) }, () => worker()));
  photos.sort((a,b) => a.model.localeCompare(b.model, "nl") || a.set.localeCompare(b.set, "nl") || a.sourcePage - b.sourcePage || a.id.localeCompare(b.id, "nl"));
  return photos;
}

// Build a compact set index. Image records are not retained in memory: each set
// keeps one lead image plus the source chunks needed to load its remaining photos on demand.
async function loadSetIndex({ collection, model, setName, query, sourceId, signal }) {
  const manifest = await fetchJson(new URL("/data/catalog.json", window.location.origin), "Catalogusmanifest", signal);
  if (!Array.isArray(manifest.pageFiles) || manifest.pageFiles.length === 0) {
    throw new Error("Catalogusmanifest bevat geen pagina-index.");
  }
  if (manifest.indexFile) {
    const safeIndex = String(manifest.indexFile).replace(/^\/+/, "");
    if (safeIndex.includes("..") || !safeIndex.endsWith(".json")) throw new Error("Ongeldig set-indexpad.");
    const index = await fetchJson(new URL("/data/" + safeIndex, window.location.origin), "Set-index", signal);
    if (!Array.isArray(index.groups) || !Array.isArray(index.models)) throw new Error("Set-index heeft een ongeldig formaat.");
    const classified = index.groups.map(group => ({ ...group, model: cleanModelName(group.model), collectionType: group.collectionType || collectionTypeFor(group.firstItem || group) }));
    const sources = uniqueSorted(classified.flatMap(group => group.sourceIds || []));
    const sourceGroups = classified.filter(group => sourceId === "all" || (group.sourceIds || []).includes(sourceId));
    const collectionGroups = sourceGroups.filter(group => collection === "all" || group.collectionType === collection);
    const modelGroups = collectionGroups.filter(group => model === "all" || group.model === cleanModelName(model));
    const filtered = modelGroups.filter(group =>
      (setName === "all" || group.set === setName) &&
      (!query.trim() || String(group.searchText || "").includes(query.trim().toLocaleLowerCase("nl-NL")))
    );
    return {
      manifest,
      groups: filtered,
      totalGroups: filtered.length,
      models: uniqueSorted(collectionGroups.map(group => group.model)),
      setOptions: uniqueSorted(modelGroups.map(group => group.set)),
      oldSets: uniqueSorted(classified.filter(group => group.collectionType === "old").map(group => group.set)),
      newSets: uniqueSorted(classified.filter(group => group.collectionType === "new").map(group => group.set)),
      sources,
      unclassifiedCount: Number(index.unclassifiedCount) || 0
    };
  }
  const groups = new Map();
  const models = new Set();
  let unclassifiedCount = 0;

  for (const file of manifest.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const safeFile = String(file).replace(/^\/+/, "");
    if (safeFile.includes("..")) throw new Error("Ongeldig cataloguspad: " + file);
    const chunk = await fetchJson(new URL("/data/" + safeFile, window.location.origin), "Cataloguspagina " + file, signal);
    if (!Array.isArray(chunk.items)) throw new Error("Cataloguspagina bevat geen items: " + file);

    for (const item of chunk.items) {
      if (!item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review") { unclassifiedCount++; continue; }
      const cleanModel = cleanModelName(item.model);
      models.add(cleanModel);
      const key = groupKey(item.model, item.set);
      if (!key) { unclassifiedCount++; continue; }
      let group = groups.get(key);
      if (!group) {
        group = { key, model: cleanModel, set: item.set, collectionType: "old", count: 0, firstItem: item, sourceOnly: true, sourceLinkKind: null, sourceUrl: null, expectedPhotoCount: expectedPhotoCount(item), completeSet: false, previewOnly: false, completeness: "missing", pageFiles: [], searchText: "", queryMatch: false, sourceIds: new Set(), existingSetAdditionCount: 0, newSetAdditionCount: 0 };
        groups.set(key, group);
      }
      if (item.sourceId) group.sourceIds.add(item.sourceId);
      for (const duplicate of item.duplicateRecords || []) if (duplicate.sourceId) group.sourceIds.add(duplicate.sourceId);
      if (item.galleryAdditionKind === "existing-set" && isPhotoItem(item)) group.existingSetAdditionCount++;
      if (item.galleryAdditionKind === "new-set" && isPhotoItem(item)) group.newSetAdditionCount++;
      const expected = expectedPhotoCount(item);
      if (expected && !group.expectedPhotoCount) group.expectedPhotoCount = expected;
      if (item.completeSet === true) group.completeSet = true;
      if (item.previewOnly === true) group.previewOnly = true;
      if (isPhotoItem(item)) {
        group.count++;
        group.sourceOnly = false;
        if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
        if (!group.pageFiles.includes(safeFile)) group.pageFiles.push(safeFile);
      }
      if (item.catalogKind === "official-source-link") {
        group.collectionType = "new";
        group.sourceLinkKind = "official-source-link";
        group.sourceUrl = item.originalUrl;
        if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
      } else if (item.catalogKind === "source-post-link" && !group.sourceLinkKind) {
        group.sourceLinkKind = "source-post-link";
        if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
      }
      group.searchText += " " + [cleanModel, item.set, item.label, item.id, item.postId, item.sourcePost].filter(Boolean).join(" ");
      if (itemMatches(item, query)) group.queryMatch = true;
    }
  }

  const classified = [...groups.values()].map(group => ({
    ...group,
    sourceIds: [...group.sourceIds].sort(),
    completeness: group.completeSet || (group.expectedPhotoCount && group.count >= group.expectedPhotoCount)
      ? "complete"
      : group.count === 0 ? "missing"
      : group.previewOnly ? "preview"
      : (group.expectedPhotoCount && group.count < group.expectedPhotoCount) ? "partial" : "available"
  }));
  const sources = uniqueSorted(classified.flatMap(group => group.sourceIds || []));
  const sourceGroups = classified.filter(group => sourceId === "all" || (group.sourceIds || []).includes(sourceId));
  const collectionGroups = sourceGroups.filter(group => collection === "all" || group.collectionType === collection);
  const modelGroups = collectionGroups.filter(group => model === "all" || group.model === cleanModelName(model));
  const filtered = modelGroups
    .filter(group => (setName === "all" || group.set === setName) && (!query.trim() || group.queryMatch))
    .sort((a,b) => a.model.localeCompare(b.model, "nl") || a.set.localeCompare(b.set, "nl"));
  return {
    manifest,
    groups: filtered,
    totalGroups: filtered.length,
    models: uniqueSorted(collectionGroups.map(group => group.model)),
    setOptions: uniqueSorted(modelGroups.map(group => group.set)),
    oldSets: uniqueSorted(classified.filter(group => group.collectionType === "old").map(group => group.set)),
    newSets: uniqueSorted(classified.filter(group => group.collectionType === "new").map(group => group.set)),
    sources,
    unclassifiedCount
  };
}

async function loadGroupPhotos(group, signal) {
  const photos = [];
  for (const file of group.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const chunk = await fetchJson(new URL("/data/" + file, window.location.origin), "Fotopagina " + file, signal);
    for (const item of chunk.items) {
      if (isPhotoItem(item) && setIdentityKey(item) === group.key) photos.push(item);
    }
  }
  return photos;
}

function App() {
  const [catalog, setCatalog] = useState({ groups: [], models: [], setOptions: [], oldSets: [], newSets: [], sources: [], totalGroups: 0, manifest: null, unclassifiedCount: 0 });
  const collection = "all";
  const [model, setModel] = useState("all");
  const [setName, setSetName] = useState("all");
  const [query, setQuery] = useState("");
  const [sourceId, setSourceId] = useState("all");
  const [additionFilter, setAdditionFilter] = useState("all");
  const [viewMode, setViewMode] = useState("images");
  const [imageItems, setImageItems] = useState([]);
  const [imageLoadKey, setImageLoadKey] = useState("");
  const [imageLoading, setImageLoading] = useState(false);
  const [imageProgress, setImageProgress] = useState({ done: 0, total: 0 });
  const [imageError, setImageError] = useState("");
  const [notice, setNotice] = useState("Sets laden…");
  const [page, setPage] = useState(0);
  const [activeGroup, setActiveGroup] = useState(null);
  const [groupPhotos, setGroupPhotos] = useState([]);
  const [detailNotice, setDetailNotice] = useState("");
  const [photoLimit, setPhotoLimit] = useState(PHOTO_PAGE_SIZE);
  const [personalLibrary, setPersonalLibrary] = useState(() => readPersonalLibrary());
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [sourceModel, setSourceModel] = useState("");
  const [sourceSet, setSourceSet] = useState("");
  const [libraryNotice, setLibraryNotice] = useState("");
  const [librarySyncStatus, setLibrarySyncStatus] = useState("Synchroniseren…");
  const [librarySyncReady, setLibrarySyncReady] = useState(false);
  const personalLibraryRef = useRef(personalLibrary);
  personalLibraryRef.current = personalLibrary;

  const syncLibraryToAccount = async library => {
    try {
      const response = await fetch("/api/library", {
        method: "PUT",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(library)
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const saved = await response.json();
      const clean = writePersonalLibrary(saved);
      personalLibraryRef.current = clean;
      setPersonalLibrary(clean);
      setLibrarySyncStatus("Gesynchroniseerd met je account");
      return true;
    } catch {
      setLibrarySyncStatus("Synchronisatie tijdelijk niet beschikbaar");
      return false;
    }
  };

  const persistLibrary = next => {
    try {
      const clean = writePersonalLibrary(next);
      personalLibraryRef.current = clean;
      setPersonalLibrary(clean);
      if (librarySyncReady) void syncLibraryToAccount(clean);
      return true;
    } catch {
      setLibraryNotice("Opslaan in deze browser is niet gelukt. Controleer de beschikbare browseropslag.");
      return false;
    }
  };

  useEffect(() => {
    let active = true;
    const syncOnStartup = async () => {
      try {
        const response = await fetch("/api/library", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const remote = await response.json();
        if (!active) return;
        const local = personalLibraryRef.current;
        const merged = {
          favorites: [...new Set([...(remote.favorites || []), ...(local.favorites || [])])],
          savedSources: [...new Map([...(remote.savedSources || []), ...(local.savedSources || [])].map(item => [item.url, item])).values()]
        };
        const clean = writePersonalLibrary(merged);
        personalLibraryRef.current = clean;
        setPersonalLibrary(clean);
        setLibrarySyncReady(true);
        setLibrarySyncStatus("Favorieten veilig gesynchroniseerd");
        await syncLibraryToAccount(clean);
      } catch {
        if (active) {
          setLibrarySyncStatus("Lokale favorieten behouden · synchronisatie niet beschikbaar");
          setLibrarySyncReady(false);
        }
      }
    };
    void syncOnStartup();
    return () => { active = false; };
  }, []);
  const toggleFavorite = key => {
    const favorites = personalLibrary.favorites.includes(key) ? personalLibrary.favorites.filter(value => value !== key) : [...personalLibrary.favorites, key];
    persistLibrary({ ...personalLibrary, favorites });
  };
  const saveSourceLink = event => {
    event.preventDefault();
    const checked = validateSourceLink(sourceUrl);
    if (!checked.valid) { setLibraryNotice(checked.reason); return; }
    if (personalLibrary.savedSources.some(item => item.url === checked.url)) { setLibraryNotice("Deze bronverwijzing staat al in je persoonlijke collectie."); return; }
    const item = { id: "saved-" + Date.now().toString(36), url: checked.url, host: checked.host, label: sourceLabel.trim() || checked.host, model: sourceModel.trim(), set: sourceSet.trim(), savedAt: new Date().toISOString() };
    if (persistLibrary({ ...personalLibrary, savedSources: [item, ...personalLibrary.savedSources] })) { setSourceUrl(""); setSourceLabel(""); setSourceModel(""); setSourceSet(""); setLibraryNotice("Bronverwijzing lokaal opgeslagen in deze Safari-browser."); }
  };
  const removeSavedSource = id => persistLibrary({ ...personalLibrary, savedSources: personalLibrary.savedSources.filter(item => item.id !== id) });
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const delay = window.setTimeout(() => {
      setNotice("Sets en modellen indexeren…");
      loadSetIndex({ collection, model, setName, query, sourceId, signal: controller.signal }).then(data => {
        if (!controller.signal.aborted) {
          setCatalog(data);
          setNotice("");
        }
      }).catch(error => {
        if (!controller.signal.aborted && error.name !== "AbortError") setNotice("Catalogus kon niet volledig worden geladen: " + error.message);
      });
    }, query ? 300 : 0);
    return () => { window.clearTimeout(delay); controller.abort(); };
  }, [collection, model, setName, query, sourceId]);

  const openOriginal = url => {
    if (url && /^https:\/\//i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
  };
  const imageManifestKey = catalog.manifest ? String(catalog.manifest.generatedAt || "") + ":" + String(catalog.manifest.itemCount || 0) : "";
  useEffect(() => {
    if (viewMode !== "images" || !catalog.manifest || !imageManifestKey || imageLoadKey === imageManifestKey) return;
    const controller = new AbortController();
    setImageLoading(true);
    setImageError("");
    setImageItems([]);
    setImageProgress({ done: 0, total: (catalog.manifest.pageFiles || []).length });
    loadAllPhotos(catalog.manifest, controller.signal, (done, total) => {
      if (!controller.signal.aborted) setImageProgress({ done, total });
    }).then(items => {
      if (!controller.signal.aborted) {
        setImageItems(items);
        setImageLoadKey(imageManifestKey);
        setImageLoading(false);
      }
    }).catch(error => {
      if (!controller.signal.aborted && error.name !== "AbortError") {
        setImageError("Afbeeldingen konden niet volledig worden geladen: " + error.message);
        setImageLoading(false);
      }
    });
    return () => controller.abort();
  }, [viewMode, imageManifestKey, imageLoadKey]);

  const openGroup = async group => {
    const previewNotice = group.completeness === "preview"
      ? `Alleen ${group.count} openbare voorbeeldfoto's beschikbaar${group.expectedPhotoCount ? `; de volledige set bevat ${group.expectedPhotoCount} foto's` : ""}.`
      : group.completeness === "partial"
        ? `${group.count} van de ${group.expectedPhotoCount} foto's beschikbaar; ${group.expectedPhotoCount - group.count} ontbreken in de geïndexeerde bron.`
        : "";
    setActiveGroup(group); setGroupPhotos([]); setPhotoLimit(PHOTO_PAGE_SIZE);
    setDetailNotice(group.sourceOnly ? (group.sourceLinkKind === "source-post-link" ? "Bronpostverwijzing. Er is geen volledige fotoreeks gekoppeld." : "Geen volledige fotoreeks gevonden in het bestaande archief.") : (previewNotice || "Foto's laden…"));
    try {
      const photos = await loadGroupPhotos(group);
      setGroupPhotos(photos);
      setDetailNotice(photos.length ? previewNotice : (group.sourceOnly ? "Geen volledige fotoreeks beschikbaar in de gekoppelde bronnen." : "Geen foto's gevonden voor deze set."));
    } catch (error) { setDetailNotice("Foto's konden niet worden geladen: " + error.message); }
  };
  const closeGroup = () => { setActiveGroup(null); setGroupPhotos([]); setDetailNotice(""); };
  useEffect(() => {
    if (!activeGroup) return;
    const onKeyDown = event => { if (event.key === "Escape") closeGroup(); };
    const previousOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKeyDown); };
  }, [activeGroup]);
  const favoriteGroups = favoritesOnly ? catalog.groups.filter(group => personalLibrary.favorites.includes(group.key)) : catalog.groups;
  const matchingGroups = favoriteGroups.filter(group =>
    additionFilter === "all" ||
    (additionFilter === "existing-set" && Number(group.existingSetAdditionCount) > 0) ||
    (additionFilter === "new-set" && Number(group.newSetAdditionCount) > 0)
  );
  const allGroups = [...matchingGroups.filter(group => group.collectionType !== "new"), ...matchingGroups.filter(group => group.collectionType === "new")];
  const groupByKey = useMemo(() => new Map(catalog.groups.map(group => [group.key, group])), [catalog.groups]);
  const filteredImages = useMemo(() => imageItems.filter(item =>
    (model === "all" || item.model === cleanModelName(model)) &&
    (setName === "all" || item.set === setName) &&
    (sourceId === "all" || item.sourceIds.includes(sourceId)) &&
    (additionFilter === "all" || item.galleryAdditionKind === additionFilter) &&
    (!query.trim() || itemMatches(item, query)) &&
    (!favoritesOnly || personalLibrary.favorites.includes(item.setKey))
  ), [imageItems, model, setName, sourceId, additionFilter, query, favoritesOnly, personalLibrary.favorites]);
  const pageSize = viewMode === "images" ? PHOTO_PAGE_SIZE : GROUP_PAGE_SIZE;
  const currentTotal = viewMode === "images" ? filteredImages.length : allGroups.length;
  const pageCount = Math.max(1, Math.ceil(currentTotal / pageSize));
  const visibleGroups = allGroups.slice(page * GROUP_PAGE_SIZE, (page + 1) * GROUP_PAGE_SIZE);
  const visibleImageItems = filteredImages.slice(page * PHOTO_PAGE_SIZE, (page + 1) * PHOTO_PAGE_SIZE);
  useEffect(() => { if (page >= pageCount && page > 0) setPage(pageCount - 1); }, [page, pageCount]);
  const visiblePhotos = groupPhotos.slice(0, photoLimit);
  const renderPagination = position => {
    const start = Math.max(0, Math.min(page - 2, pageCount - 5));
    const end = Math.min(pageCount, start + 5);
    return currentTotal > pageSize ? <nav className="pagination" aria-label={position === "top" ? "Paginering bovenaan" : "Paginering onderaan"}>
      <span>{viewMode === "images" ? "Afbeeldingen" : "Sets"} {(page * pageSize + 1).toLocaleString("nl-NL")}–{Math.min((page + 1) * pageSize, currentTotal).toLocaleString("nl-NL")} van {currentTotal.toLocaleString("nl-NL")}</span>
      <div className="page-number-list" aria-label="Direct naar pagina">
        {Array.from({ length: end - start }, (_, index) => start + index).map(index => <button type="button" key={index} className={"page-number" + (page === index ? " active" : "")} aria-current={page === index ? "page" : undefined} disabled={!!notice || imageLoading} onClick={() => { setPage(index); closeGroup(); }}>{index + 1}</button>)}
      </div>
      <label className="page-select">Pagina<select value={page} disabled={!!notice || imageLoading} onChange={e => { setPage(Number(e.target.value)); closeGroup(); }}>{Array.from({ length: pageCount }, (_, index) => <option key={index} value={index}>{index + 1}</option>)}</select><span>van {pageCount}</span></label>
    </nav> : null;
  };
  const scrollPageUp = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const renderSetCard = group => {
    const girlsReleasedUrl = group.girlsReleasedSourceUrl || null;
    const hasGirlsReleasedSource = group.hasGirlsReleasedSource === true && Boolean(girlsReleasedUrl);
    return <article className={group.expandedFromSingle ? "set-card expanded" : "set-card"} key={group.key}>
      <button className={"favorite-button" + (personalLibrary.favorites.includes(group.key) ? " is-favorite" : "")} onClick={() => toggleFavorite(group.key)} aria-label={personalLibrary.favorites.includes(group.key) ? "Verwijder uit favorieten" : "Bewaar als favoriet"} aria-pressed={personalLibrary.favorites.includes(group.key)} title={personalLibrary.favorites.includes(group.key) ? "Verwijder favoriet" : "Bewaar favoriet"}>{personalLibrary.favorites.includes(group.key) ? "♥" : "♡"}</button>
      <button className="set-lead" onClick={() => openGroup(group)}>
        <span className={"set-preview" + (hasGirlsReleasedSource ? " girlsreleased-preview" : "")}>
          {usableThumbnailUrl(group.firstItem.thumbnailUrl) ? <img src={group.firstItem.thumbnailUrl} loading="lazy" alt={"Eerste foto van " + group.model + " set " + group.set} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-missing"); }} /> : <span className="source-only-preview">{group.firstItem.thumbnailUrl ? "Preview niet beschikbaar · open bron" : group.sourceLinkKind === "source-post-link" ? "ViperGirls-set · bronpost" : "Officiële setvermelding"}</span>}
          {hasGirlsReleasedSource && <span className="girlsreleased-source-badge">GirlsReleased</span>}
          <span className="photo-count">{group.sourceLinkKind === "source-post-link" && group.sourceOnly ? "ViperGirls-bronpost" : group.sourceOnly ? "Officiële bron" : group.completeness === "preview" ? group.count + " voorbeeldfoto's" : group.completeness === "partial" ? group.count + "/" + group.expectedPhotoCount + " foto's" : group.count + " foto's"}</span>
          {group.addedAt ? <span className="new-set-badge" title="Nieuw toegevoegd aan de collectie">NIEUW</span> : null}
        </span>
        <span className="set-title"><strong>{group.model}</strong><span>Set {group.set}</span>{group.expandedFromSingle && <small className="expansion-label">Uitgebreid · van 1 naar {group.count} foto’s</small>}{group.existingSetAdditionCount > 0 && <small className="expansion-label">{group.existingSetAdditionCount.toLocaleString("nl-NL")} aanvullingen op bestaande set</small>}{group.newSetAdditionCount > 0 && <small className="expansion-label">Nieuwe set · {group.newSetAdditionCount.toLocaleString("nl-NL")} foto’s</small>}{group.addedAt && <small>Toegevoegd aan galerij: {new Date(group.addedAt + "T00:00:00").toLocaleDateString("nl-NL")}</small>}<small>{group.count > 0 ? (group.completeness === "preview" ? "Bekijk voorbeelden ↗" : "Bekijk fotoset ↗") : group.collectionType === "new" ? "Geen foto's in archief" : "Bekijk set ↗"}</small></span>
      </button>
      {hasGirlsReleasedSource && <a className="girlsreleased-card-source" href={girlsReleasedUrl} target="_blank" rel="noopener noreferrer">Open GirlsReleased-set ↗</a>}
    </article>;
  };

  const renderImageCard = item => {
    const group = groupByKey.get(item.setKey);
    const sources = item.sourceIds.length ? item.sourceIds.map(sourceNameForId) : ["Archief"];
    return <article className="image-card" key={item.id}>
      <a className="image-card-preview" href={item.originalUrl} target="_blank" rel="noopener noreferrer" aria-label={"Open origineel: " + item.model + " set " + item.set}>
        <img src={item.thumbnailUrl} loading="lazy" decoding="async" alt={item.model + " · set " + item.set} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-card-missing"); }} />
        {item.galleryAdditionKind === "existing-set" && <span className="image-addition-badge">AANVULLING</span>}
        {item.galleryAdditionKind === "new-set" && <span className="image-addition-badge new">NIEUWE SET</span>}
      </a>
      <div className="image-card-meta">
        <strong>{item.model}</strong>
        <span>Set {item.set}</span>
        <small>{sources.join(" · ")}</small>
        <div>
          {group && <button type="button" onClick={() => openGroup(group)}>Bekijk volledige set</button>}
          <a href={item.originalUrl} target="_blank" rel="noopener noreferrer">Open origineel ↗</a>
        </div>
      </div>
    </article>;
  };

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">TD</span><div><strong>TOKYODOLL</strong><small>GALLERY INDEX</small></div></div>
      <div className="top-actions"><button className={"favorites-toggle" + (favoritesOnly ? " active" : "")} onClick={() => { setFavoritesOnly(value => !value); setPage(0); closeGroup(); }} aria-pressed={favoritesOnly}>♡ Favorieten <span>{personalLibrary.favorites.length}</span></button><a className="source-link" href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bronthread <span>↗</span></a></div>
    </header>
    <section className="intro">
      <div className="eyebrow">SOURCE-BASED COLLECTION</div>
      <h1>TokyoDoll <em>Gallery</em></h1>
      <p>Doorzoek alle afbeeldingen in één galerij of schakel over naar het overzicht per model en set. Nieuwe aanvullingen op bestaande sets blijven herkenbaar.</p>
      <div className="stats">
        <div><strong>{(catalog.manifest?.itemCount || 0).toLocaleString("nl-NL")}</strong><span>geïndexeerde links</span></div>
        <div><strong>{catalog.models.length.toLocaleString("nl-NL")}</strong><span>modellen</span></div>
        <div><strong>{catalog.totalGroups.toLocaleString("nl-NL")}</strong><span>sets in selectie</span></div>
      </div>
    </section>
    <div className="gallery-mode-switch" role="group" aria-label="Galerijweergave">
      <button type="button" className={viewMode === "images" ? "active" : ""} aria-pressed={viewMode === "images"} onClick={() => { setViewMode("images"); setPage(0); closeGroup(); }}>Alle afbeeldingen</button>
      <button type="button" className={viewMode === "sets" ? "active" : ""} aria-pressed={viewMode === "sets"} onClick={() => { setViewMode("sets"); setPage(0); closeGroup(); }}>Sets</button>
    </div>
    <section className="filters" aria-label="Filters">
      <label>MODEL
        <select value={model} onChange={e => { setModel(e.target.value); setSetName("all"); setPage(0); closeGroup(); }}>
          <option value="all">Alle modellen</option>
          {catalog.models.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <label>SET
        <select value={setName} onChange={e => { setSetName(e.target.value); setPage(0); closeGroup(); }}>
          <option value="all">Alle sets</option>
          {catalog.setOptions.map(x => <option key={x} value={x}>Set {x}</option>)}
        </select>
      </label>
      <label>BRON
        <select value={sourceId} onChange={e => { setSourceId(e.target.value); setPage(0); closeGroup(); }}>
          <option value="all">Alle bronnen</option>
          {catalog.sources.map(id => <option key={id} value={id}>{sourceNameForId(id)}</option>)}
        </select>
      </label>
      <label>TOEVOEGINGEN
        <select value={additionFilter} onChange={e => { setAdditionFilter(e.target.value); setPage(0); closeGroup(); }}>
          <option value="all">Alle foto's</option>
          <option value="existing-set">Aanvullingen bestaande sets</option>
          <option value="new-set">Nieuwe sets</option>
        </select>
      </label>
      <label className="search-label">ZOEKEN
        <input value={query} onChange={e => { setQuery(e.target.value); setPage(0); closeGroup(); }} placeholder="Model, set of post…" />
      </label>
    </section>
    {notice && <div className="notice" role="status">{notice}</div>}
    <ReviewQueue manifest={catalog.manifest} />
    {catalog.unclassifiedCount > 0 && <div className="result-bar"><span>{catalog.unclassifiedCount.toLocaleString("nl-NL")} items staan apart ter beoordeling en zijn niet opgenomen in de hoofdcollectie.</span></div>}
    <section className="collection-section" aria-label="Volledige collectie">
      {viewMode === "images" ? <>
        <div className="collection-heading"><div><div className="eyebrow">ÉÉN DOORZOEKBARE FOTOGALERIJ</div><h2>Alle afbeeldingen</h2></div><span>{filteredImages.length.toLocaleString("nl-NL")} foto's</span></div>
        {imageLoading && <div className="notice" role="status">Afbeeldingen indexeren… {imageProgress.done.toLocaleString("nl-NL")} / {imageProgress.total.toLocaleString("nl-NL")} catalogusdelen</div>}
        {imageError && <div className="notice" role="alert">{imageError}</div>}
        {renderPagination("top")}
        {!imageLoading && visibleImageItems.length === 0 ? <div className="empty"><strong>Geen afbeeldingen gevonden</strong><span>Pas de model-, set-, bron- of toevoegingsfilter aan.</span></div> : <section className="image-gallery" aria-label="Alle afbeeldingen">
          {visibleImageItems.map(item => renderImageCard(item))}
        </section>}
        {renderPagination("bottom")}
      </> : <>
        <div className="collection-heading"><div><div className="eyebrow">VOLLEDIGE COLLECTIE</div><h2>Alle sets</h2></div><span>{allGroups.length.toLocaleString("nl-NL")} sets</span></div>
        {renderPagination("top")}
        {visibleGroups.length === 0 ? <div className="empty"><strong>Geen sets gevonden</strong><span>Pas de model-, set-, bron- of toevoegingsfilter aan.</span></div> : <section className="set-grid" aria-label="Alle sets">
          {visibleGroups.map(group => renderSetCard(group))}
        </section>}
        {renderPagination("bottom")}
      </>}
    </section>
    <section className="personal-library" aria-label="Persoonlijke collectie">
      <div className="personal-library-head"><div><div className="eyebrow">PERSOONLIJKE COLLECTIE</div><h2>Favorieten & bronverwijzingen</h2></div><span>{personalLibrary.favorites.length} favorieten · {personalLibrary.savedSources.length} bewaarde links · {librarySyncStatus}</span></div>
      <p className="library-explainer">Je favorieten en bewaarde bronlinks worden veilig aan je Cloudflare Access-account gekoppeld en tussen browsers gesynchroniseerd. Er blijft ook een lokale reservekopie in deze browser bewaard.</p>
      <form className="source-save-form" onSubmit={saveSourceLink}>
        <label>OPENBARE BRONLINK<input type="url" required value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} placeholder="https://vipergirls.to/… of https://models-heaven.club/…" /></label>
        <div className="source-save-fields"><label>NAAM / OMSCHRIJVING<input value={sourceLabel} onChange={e => setSourceLabel(e.target.value)} placeholder="Bijv. TokyoDoll collectie" /></label><label>MODEL (optioneel)<input value={sourceModel} onChange={e => setSourceModel(e.target.value)} placeholder="Modelnaam" /></label><label>SET (optioneel)<input value={sourceSet} onChange={e => setSourceSet(e.target.value)} placeholder="Setnummer" /></label></div>
        <button type="submit" className="library-save-button">Bewaar bronlink</button>
      </form>
      {libraryNotice && <div className="library-notice" role="status">{libraryNotice}</div>}
      {personalLibrary.savedSources.length > 0 && <div className="saved-source-list"><strong>Opgeslagen bronlinks</strong>{personalLibrary.savedSources.map(item => <article className="saved-source-item" key={item.id}><div><strong>{item.label}</strong><span>{[item.model,item.set ? "Set " + item.set : ""].filter(Boolean).join(" · ") || item.host}</span><small>{item.url}</small></div><div className="saved-source-actions"><a href={item.url} target="_blank" rel="noopener noreferrer">Open ↗</a><button type="button" onClick={() => removeSavedSource(item.id)}>Verwijder</button></div></article>)}</div>}
      {personalLibrary.favorites.length > 0 && <div className="favorite-summary"><strong>{personalLibrary.favorites.length} favoriete sets opgeslagen.</strong><span>Gebruik de favorietknop op een set om deze toe te voegen of te verwijderen.</span></div>}
    </section>
    <section className="source-directory" aria-label="Externe bronnen">
      <div className="source-directory-heading">
        <div><div className="eyebrow">BRONNEN</div><h2>Uitbreiding van de collectie</h2></div>
        <p>Open aanvullende TokyoDoll-bronnen rechtstreeks. Externe media blijven op de oorspronkelijke website; deze links worden niet als reeds geïndexeerde sets geteld.</p>
      </div>
      <div className="source-directory-grid">
        {SOURCE_DIRECTORY.map(source => <article className="source-entry" key={source.id}>
          <div className="source-entry-heading"><strong>{source.name}</strong><span>{source.status}</span></div>
          <p>{source.description}</p>
          <a href={source.href} target="_blank" rel="noopener noreferrer">Open bron ↗</a>
        </article>)}
      </div>
    </section>
    {activeGroup && <div className="set-overlay" role="dialog" aria-modal="true" aria-label={"Fotoreeks " + activeGroup.model + " " + activeGroup.set}>
      <div className="set-dialog">
        <div className="set-dialog-head"><div><strong>{activeGroup.model}</strong><span>{activeGroup.set ? "Set " + activeGroup.set : "Overige afbeeldingen"} · {activeGroup.sourceLinkKind === "source-post-link" && activeGroup.sourceOnly ? "ViperGirls-bronpost" : activeGroup.sourceOnly ? "officiële bronvermelding" : activeGroup.completeness === "preview" ? activeGroup.count + " voorbeeldfoto's" : activeGroup.completeness === "partial" ? activeGroup.count + "/" + activeGroup.expectedPhotoCount + " foto's" : activeGroup.count + " foto's"}</span>{activeGroup.girlsReleasedSourceUrl && <a className="girlsreleased-detail-source" href={activeGroup.girlsReleasedSourceUrl} target="_blank" rel="noopener noreferrer">Open GirlsReleased-setpagina ↗</a>}</div><button className="close-set" onClick={closeGroup}>Sluiten ✕</button></div>
        {detailNotice && <div className="notice">{detailNotice}</div>}
        {activeGroup.sourceOnly && activeGroup.sourceUrl && <div className="source-only-detail"><strong>Geen volledige fotoreeks gekoppeld</strong><span>De officiële bronvermelding blijft beschikbaar.</span><a href={activeGroup.sourceUrl} target="_blank" rel="noreferrer">Open officiële bronpagina ↗</a></div>}
        <div className="set-photo-grid">{visiblePhotos.map((item,index) => <article className="set-photo" key={item.id}>
          {usableThumbnailUrl(item.thumbnailUrl) ? <a href={item.originalUrl} target="_blank" rel="noreferrer"><img src={item.thumbnailUrl} loading="lazy" alt={item.label || ("Foto " + (index+1))} onError={e => { e.currentTarget.style.visibility = "hidden"; }} /></a> : <div className="source-only-detail"><strong>{item.label}</strong><span>{item.sourceId === "vipergirls-additional" ? "ViperGirls · post #" + item.postId : item.thumbnailUrl ? "Preview niet beschikbaar · externe bron" : (item.contentType || "Bronvermelding")}</span><a href={item.sourcePost || item.originalUrl} target="_blank" rel="noreferrer">{item.sourcePost ? "Open oorspronkelijke bronpost ↗" : item.sourceId === "vipergirls-additional" ? "Open oorspronkelijke bronpost ↗" : "Open officiële setpagina ↗"}</a></div>}
          {usableThumbnailUrl(item.thumbnailUrl) && <div><span>{activeGroup.completeness === "preview" ? "Voorbeeld " : "Foto "}{index+1}</span><a href={item.originalUrl} target="_blank" rel="noreferrer">Open origineel ↗</a></div>}
        </article>)}</div>
        {groupPhotos.length > photoLimit && <button className="load-more" onClick={() => setPhotoLimit(n => n + PHOTO_PAGE_SIZE)}>Toon volgende fotos</button>}
      </div>
    </div>}
    <footer><span>Index only · geen afbeeldingen gehost of gekopieerd</span><a href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bekijk bronthread ↗</a></footer>
    <button type="button" className="page-up" onClick={scrollPageUp} aria-label="Terug naar boven" title="Page up">↑ <span>Page up</span></button>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
