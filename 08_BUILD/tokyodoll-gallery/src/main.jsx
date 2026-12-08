import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import ReviewQueue from "./ReviewQueue.jsx";
import { SOURCE_DIRECTORY } from "./source-directory.js";
import { collectionTypeFor } from "./collection-classification.js";
import { cleanModelName, expectedPhotoCount, isPhotoItem, setIdentityKey } from "./set-identity.js";
import { readPersonalLibrary, writePersonalLibrary, validateSourceLink } from "./personal-library.js";
import { getAddedDateOptions, filterGroupsByAddedDate } from "./gallery-added-date.js";

const SOURCE_THREAD = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/";
const GROUP_PAGE_SIZE = 24;
const PHOTO_PAGE_SIZE = 60;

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

// Build a compact set index. Image records are not retained in memory: each set
// keeps one lead image plus the source chunks needed to load its remaining photos on demand.
async function loadSetIndex({ collection, model, setName, query, signal }) {
  const manifest = await fetchJson(new URL("/data/catalog.json", window.location.origin), "Catalogusmanifest", signal);
  if (!Array.isArray(manifest.pageFiles) || manifest.pageFiles.length === 0) {
    throw new Error("Catalogusmanifest bevat geen pagina-index.");
  }
  if (manifest.indexFile) {
    const safeIndex = String(manifest.indexFile).replace(/^\/+/, "");
    if (safeIndex.includes("..") || !safeIndex.endsWith(".json")) throw new Error("Ongeldig set-indexpad.");
    const index = await fetchJson(new URL("/data/" + safeIndex, window.location.origin), "Set-index", signal);
    if (!Array.isArray(index.groups) || !Array.isArray(index.models)) throw new Error("Set-index heeft een ongeldig formaat.");
    const dateBaseline = await fetchJson(new URL("/data/added-date-baseline.json", window.location.origin), "Toevoegingsdatums", signal);
    if (dateBaseline.schemaVersion !== 1 || dateBaseline.kind !== "gallery-added-date-baseline" ||
        !dateBaseline.dates || typeof dateBaseline.dates !== "object" || Array.isArray(dateBaseline.dates)) {
      throw new Error("Toevoegingsdatumindex heeft een ongeldig formaat.");
    }
    const classified = index.groups.map(group => ({
      ...group,
      addedAt: group.addedAt || dateBaseline.dates[group.key] || null,
      model: cleanModelName(group.model),
      collectionType: group.collectionType || collectionTypeFor(group.firstItem || group)
    }));
    const collectionGroups = classified.filter(group => collection === "all" || group.collectionType === collection);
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
        group = { key, model: cleanModel, set: item.set, collectionType: "old", count: 0, availableCount: 0, thumbnailAvailableCount: 0, originalAvailableCount: 0, brokenCount: 0, blockedCount: 0, unverifiedCount: 0, firstItem: item, sourceOnly: true, sourceLinkKind: null, sourceUrl: null, expectedPhotoCount: expectedPhotoCount(item), completeSet: false, previewOnly: false, completeness: "missing", pageFiles: [], searchText: "", queryMatch: false };
        groups.set(key, group);
      }
      const expected = expectedPhotoCount(item);
      if (expected && !group.expectedPhotoCount) group.expectedPhotoCount = expected;
      if (item.completeSet === true) group.completeSet = true;
      if (item.previewOnly === true) group.previewOnly = true;
      if (isPhotoItem(item)) {
        group.count++;
        group.sourceOnly = false;
        if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
        if (item.thumbnailAvailability === "available") {
          group.thumbnailAvailableCount++;
          if (group.firstItem?.thumbnailAvailability !== "available") group.firstItem = item;
        }
        if (item.originalAvailability === "available") group.originalAvailableCount++;
        if (item.thumbnailAvailability === "available" && item.originalAvailability === "available") group.availableCount++;
        if ([ "broken", "blocked", "wrong-content-type", "network-error", "unsupported-method" ].includes(item.thumbnailAvailability) ||
            [ "broken", "blocked", "wrong-content-type", "network-error", "unsupported-method" ].includes(item.originalAvailability)) group.brokenCount++;
        if (item.thumbnailAvailability === "blocked" || item.originalAvailability === "blocked") group.blockedCount++;
        if (item.thumbnailAvailability === "unverified" || item.originalAvailability === "unverified") group.unverifiedCount++;
        if (!group.pageFiles.includes(safeFile)) group.pageFiles.push(safeFile);
      }
      if (item.catalogKind === "official-source-link") {
        group.collectionType = "new";
        group.sourceLinkKind = "official-source-link";
        group.sourceUrl = item.originalUrl;
        if (item.thumbnailAvailability === "available" && group.firstItem?.thumbnailAvailability !== "available") group.firstItem = item;
        else if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
      } else if (item.catalogKind === "source-post-link" && !group.sourceLinkKind) {
        group.sourceLinkKind = "source-post-link";
        if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
      }
      group.searchText += " " + [cleanModel, item.set, item.label, item.id, item.postId, item.sourcePost].filter(Boolean).join(" ");
      if (itemMatches(item, query)) group.queryMatch = true;
    }
  }

  const classified = [...groups.values()].map(group => {
    let completeness;
    if (group.count === 0) completeness = group.firstItem?.thumbnailAvailability === "available" ? "preview" : "missing";
    else if (group.unverifiedCount > 0) completeness = group.availableCount > 0 ? "partial" : "unverified";
    else if (group.availableCount === 0) completeness = "unavailable";
    else if (group.expectedPhotoCount && group.availableCount >= group.expectedPhotoCount && group.brokenCount === 0) completeness = "complete";
    else if (group.previewOnly) completeness = "preview";
    else if (group.brokenCount > 0 || (group.expectedPhotoCount && group.availableCount < group.expectedPhotoCount)) completeness = "partial";
    else completeness = "available";
    return { ...group, completeness };
  });
  const collectionGroups = classified.filter(group => collection === "all" || group.collectionType === collection);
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
  const [catalog, setCatalog] = useState({ groups: [], models: [], setOptions: [], oldSets: [], newSets: [], totalGroups: 0, manifest: null, unclassifiedCount: 0 });
  const [collection, setCollection] = useState("new");
  const [model, setModel] = useState("all");
  const [setName, setSetName] = useState("all");
  const [query, setQuery] = useState("");
  const [addedDate, setAddedDate] = useState("all");
  const [dateSort, setDateSort] = useState("newest");
  const [notice, setNotice] = useState("Sets laden…");
  const [oldPage, setOldPage] = useState(0);
  const [newPage, setNewPage] = useState(0);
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

  const persistLibrary = next => {
    try { setPersonalLibrary(writePersonalLibrary(next)); return true; }
    catch { setLibraryNotice("Opslaan in Safari is niet gelukt. Controleer de beschikbare browseropslag."); return false; }
  };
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
      loadSetIndex({ collection, model, setName, query, signal: controller.signal }).then(data => {
        if (!controller.signal.aborted) {
          setCatalog(data);
          setNotice("");
        }
      }).catch(error => {
        if (!controller.signal.aborted && error.name !== "AbortError") setNotice("Catalogus kon niet volledig worden geladen: " + error.message);
      });
    }, query ? 300 : 0);
    return () => { window.clearTimeout(delay); controller.abort(); };
  }, [collection, model, setName, query]);

  const openOriginal = url => {
    if (url && /^https:\/\//i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
  };
  const openGroup = async group => {
    const previewNotice = group.completeness === "preview"
      ? "Alleen " + (group.thumbnailAvailableCount || group.availableCount) + " openbare voorbeeldfoto’s beschikbaar" + (group.expectedPhotoCount ? "; de volledige set bevat " + group.expectedPhotoCount + " foto’s." : ".")
      : group.completeness === "partial"
        ? group.availableCount + " van " + (group.expectedPhotoCount || group.count) + " foto’s en originele links zijn bereikbaar; " + group.brokenCount + " fotoverwijzingen zijn niet beschikbaar."
        : group.completeness === "unverified"
          ? group.count + " fotoverwijzingen zijn nog niet live gevalideerd."
          : group.completeness === "unavailable"
            ? "Geen werkende beeldlinks gevonden bij " + group.count + " fotoverwijzingen."
            : group.completeness === "complete"
              ? group.availableCount + " foto’s en originele links zijn live gecontroleerd."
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
  const dateOptions = getAddedDateOptions(catalog.groups);
  const favoriteGroups = favoritesOnly
    ? catalog.groups.filter(group => personalLibrary.favorites.includes(group.key))
    : catalog.groups;
  const matchingGroups = filterGroupsByAddedDate(favoriteGroups, addedDate, dateSort);
  const oldGroups = matchingGroups.filter(group => group.collectionType !== "new");
  const newGroups = matchingGroups.filter(group => group.collectionType === "new");
  const oldPageCount = Math.max(1, Math.ceil(oldGroups.length / GROUP_PAGE_SIZE));
  const newPageCount = Math.max(1, Math.ceil(newGroups.length / GROUP_PAGE_SIZE));
  const visibleOldGroups = oldGroups.slice(oldPage * GROUP_PAGE_SIZE, (oldPage + 1) * GROUP_PAGE_SIZE);
  const visibleNewGroups = newGroups.slice(newPage * GROUP_PAGE_SIZE, (newPage + 1) * GROUP_PAGE_SIZE);
  useEffect(() => { if (oldPage >= oldPageCount && oldPage > 0) setOldPage(oldPageCount - 1); }, [oldPage, oldPageCount]);
  useEffect(() => { if (newPage >= newPageCount && newPage > 0) setNewPage(newPageCount - 1); }, [newPage, newPageCount]);
  const visiblePhotos = groupPhotos.slice(0, photoLimit);
  const renderSetCard = group => <article className="set-card" key={group.key}>
    <button className={"favorite-button" + (personalLibrary.favorites.includes(group.key) ? " is-favorite" : "")} onClick={() => toggleFavorite(group.key)} aria-label={personalLibrary.favorites.includes(group.key) ? "Verwijder uit favorieten" : "Bewaar als favoriet"} aria-pressed={personalLibrary.favorites.includes(group.key)} title={personalLibrary.favorites.includes(group.key) ? "Verwijder favoriet" : "Bewaar favoriet"}>{personalLibrary.favorites.includes(group.key) ? "♥" : "♡"}</button>
    <button className="set-lead" onClick={() => openGroup(group)}>
      <span className="set-preview">
        {group.firstItem.thumbnailUrl && /^https:\/\//i.test(group.firstItem.thumbnailUrl) ? <img src={group.firstItem.thumbnailUrl} loading="lazy" alt={"Eerste foto van " + group.model + " set " + group.set} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-missing"); }} /> : <span className="source-only-preview">{group.count > 0 ? "Preview laden vanaf bron" : group.sourceLinkKind === "source-post-link" ? "ViperGirls-set · bronpost" : "Officiële setvermelding"}</span>}
        <span className="photo-count">{group.sourceLinkKind === "source-post-link" && group.sourceOnly ? "ViperGirls-bronpost" : group.sourceOnly ? "Officiële bron" : group.completeness === "complete" ? group.availableCount + "/" + group.expectedPhotoCount + " gecontroleerd" : group.availableCount > 0 ? group.availableCount + " beschikbaar · " + group.count + " refs" : group.count + " refs · niet gevalideerd"}</span>
      </span>
       <span className="set-title"><strong>{group.model}</strong><span>Set {group.set}</span>{group.addedAt && <small>Toegevoegd aan galerij: {new Date(group.addedAt + "T00:00:00").toLocaleDateString("nl-NL")}</small>}<small>{group.count > 0 ? (group.completeness === "complete" ? "Bekijk gecontroleerde fotoset ↗" : group.completeness === "unverified" ? "Live linkcontrole ontbreekt" : group.completeness === "partial" ? "Bekijk gedeeltelijk beschikbare set ↗" : "Bekijk fotoset ↗") : group.collectionType === "new" ? "Geen foto’s in archief" : "Bekijk set ↗"}</small></span>
    </button>
  </article>;

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">TD</span><div><strong>TOKYODOLL</strong><small>GALLERY INDEX</small></div></div>
      <div className="top-actions"><button className={"favorites-toggle" + (favoritesOnly ? " active" : "")} onClick={() => { setFavoritesOnly(value => !value); setOldPage(0); setNewPage(0); closeGroup(); }} aria-pressed={favoritesOnly}>♡ Favorieten <span>{personalLibrary.favorites.length}</span></button><a className="source-link" href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bronthread <span>↗</span></a></div>
    </header>
    <section className="intro">
      <div className="eyebrow">SOURCE-BASED COLLECTION</div>
      <h1>TokyoDoll <em>Gallery</em></h1>
      <p>Bekijk eerst één voorvertoning per model en set. Open een set om de overige foto's te bekijken.</p>
      <div className="stats">
        <div><strong>{(catalog.manifest?.itemCount || 0).toLocaleString("nl-NL")}</strong><span>geïndexeerde links</span></div>
        <div><strong>{catalog.models.length.toLocaleString("nl-NL")}</strong><span>modellen</span></div>
        <div><strong>{catalog.totalGroups.toLocaleString("nl-NL")}</strong><span>sets in selectie</span></div>
      </div>
    </section>
    <section className="filters" aria-label="Filters">
      <label>COLLECTIE
        <select value={collection} onChange={e => { setCollection(e.target.value); setModel("all"); setSetName("all"); setAddedDate("all"); setOldPage(0); setNewPage(0); closeGroup(); }}>
          <option value="new">Alleen nieuwe sets</option>
          <option value="old">Alleen oude sets</option>
          <option value="all">Alle sets</option>
        </select>
      </label>
      <label>MODEL
        <select value={model} onChange={e => { setModel(e.target.value); setSetName("all"); setAddedDate("all"); setOldPage(0); setNewPage(0); closeGroup(); }}>
          <option value="all">Alle modellen</option>
          {catalog.models.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <label>SET
        <select value={setName} onChange={e => { setSetName(e.target.value); setAddedDate("all"); setOldPage(0); setNewPage(0); closeGroup(); }}>
          <option value="all">Alle sets</option>
          {catalog.setOptions.map(x => <option key={x} value={x}>Set {x}</option>)}
        </select>
      </label>
      <label className="search-label">ZOEKEN
        <input value={query} onChange={e => { setQuery(e.target.value); setAddedDate("all"); setOldPage(0); setNewPage(0); closeGroup(); }} placeholder="Model, set of post…" />
      </label>
      <label>TOEGEVOEGD AAN GALERIJ
        <select value={addedDate} onChange={e => { setAddedDate(e.target.value); setOldPage(0); setNewPage(0); closeGroup(); }}>
          <option value="all">Alle datums</option>
          {dateOptions.map(date => <option key={date} value={date}>{new Date(date + "T00:00:00").toLocaleDateString("nl-NL")}</option>)}
        </select>
      </label>
      <label>SORTEER DATUM
        <select value={dateSort} onChange={e => { setDateSort(e.target.value); setOldPage(0); setNewPage(0); }}>
          <option value="newest">Nieuwste eerst</option>
          <option value="oldest">Oudste eerst</option>
        </select>
      </label>
    </section>
    {notice && <div className="notice" role="status">{notice}</div>}
    <ReviewQueue manifest={catalog.manifest} />
    {catalog.unclassifiedCount > 0 && <div className="result-bar"><span>{catalog.unclassifiedCount.toLocaleString("nl-NL")} items staan apart ter beoordeling en zijn niet opgenomen in de hoofdcollectie.</span></div>}
    {(collection === "old" || collection === "all") && <section className="collection-section" aria-label="Bestaande collectie">
      <div className="collection-heading"><div><div className="eyebrow">BESTAANDE COLLECTIE</div><h2>Oude sets</h2></div><span>{oldGroups.length.toLocaleString("nl-NL")} sets</span></div>
      {visibleOldGroups.length === 0 ? <div className="empty"><strong>Geen bestaande sets gevonden</strong><span>Pas de model- of setselectie aan.</span></div> : <section className="set-grid" aria-label="Bestaande sets">
        {visibleOldGroups.map(group => renderSetCard(group))}
      </section>}
      {oldGroups.length > GROUP_PAGE_SIZE && <nav className="pagination" aria-label="Paginering bestaande sets">
        <button disabled={oldPage === 0 || !!notice} onClick={() => { setOldPage(0); closeGroup(); }}>Eerste</button>
        <button disabled={oldPage === 0 || !!notice} onClick={() => { setOldPage(p => p - 1); closeGroup(); }}>Vorige</button>
        <span>Sets {(oldPage * GROUP_PAGE_SIZE + 1).toLocaleString("nl-NL")}–{Math.min((oldPage + 1) * GROUP_PAGE_SIZE, oldGroups.length).toLocaleString("nl-NL")} van {oldGroups.length.toLocaleString("nl-NL")}</span>
        <button disabled={oldPage + 1 >= oldPageCount || !!notice} onClick={() => { setOldPage(p => p + 1); closeGroup(); }}>Volgende</button>
        <button disabled={oldPage + 1 >= oldPageCount || !!notice} onClick={() => { setOldPage(oldPageCount - 1); closeGroup(); }}>Laatste</button>
      </nav>}
    </section>}
    {(collection === "new" || collection === "all") && <section className="collection-section new-collection" aria-label="Nieuwe officiële sets">
      <div className="collection-heading"><div><div className="eyebrow">OFFICIËLE TOKYODOLL-UPDATES</div><h2>Nieuwe sets</h2></div><span>{newGroups.length.toLocaleString("nl-NL")} sets</span></div>
      <p className="collection-note">Nieuwe officiële updates. Complete fotoreeksen openen rechtstreeks in de galerij. Gedeeltelijke reeksen en sets met uitsluitend openbare voorbeeldfoto's worden met aantallen en status gemarkeerd.</p>
      {visibleNewGroups.length === 0 ? <div className="empty"><strong>Geen nieuwe officiële sets gevonden</strong><span>Pas de model- of setselectie aan.</span></div> : <section className="set-grid" aria-label="Nieuwe officiële sets">
        {visibleNewGroups.map(group => renderSetCard(group))}
      </section>}
      {newGroups.length > GROUP_PAGE_SIZE && <nav className="pagination" aria-label="Paginering nieuwe sets">
        <button disabled={newPage === 0 || !!notice} onClick={() => { setNewPage(0); closeGroup(); }}>Eerste</button>
        <button disabled={newPage === 0 || !!notice} onClick={() => { setNewPage(p => p - 1); closeGroup(); }}>Vorige</button>
        <span>Sets {(newPage * GROUP_PAGE_SIZE + 1).toLocaleString("nl-NL")}–{Math.min((newPage + 1) * GROUP_PAGE_SIZE, newGroups.length).toLocaleString("nl-NL")} van {newGroups.length.toLocaleString("nl-NL")}</span>
        <button disabled={newPage + 1 >= newPageCount || !!notice} onClick={() => { setNewPage(p => p + 1); closeGroup(); }}>Volgende</button>
        <button disabled={newPage + 1 >= newPageCount || !!notice} onClick={() => { setNewPage(newPageCount - 1); closeGroup(); }}>Laatste</button>
      </nav>}
    </section>}
    <section className="personal-library" aria-label="Persoonlijke collectie">
      <div className="personal-library-head"><div><div className="eyebrow">PERSOONLIJKE COLLECTIE</div><h2>Favorieten & bronverwijzingen</h2></div><span>{personalLibrary.favorites.length} favorieten · {personalLibrary.savedSources.length} bewaarde links</span></div>
      <p className="library-explainer">Bewaar sets als favoriet en voeg links uit geregistreerde bronnen toe. Dit gebeurt lokaal in Safari op dit apparaat; er wordt niets van bronwebsites opgehaald, gekopieerd of ingesloten.</p>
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
         <div className="set-dialog-head"><div><strong>{activeGroup.model}</strong><span>{activeGroup.set ? "Set " + activeGroup.set : "Overige afbeeldingen"} · {activeGroup.sourceLinkKind === "source-post-link" && activeGroup.sourceOnly ? "ViperGirls-bronpost" : activeGroup.sourceOnly ? "officiële bronvermelding" : activeGroup.completeness === "complete" ? activeGroup.availableCount + "/" + activeGroup.expectedPhotoCount + " gecontroleerd" : activeGroup.availableCount > 0 ? activeGroup.availableCount + " beschikbaar · " + activeGroup.count + " refs" : activeGroup.count + " refs · niet gevalideerd"}</span></div><button className="close-set" onClick={closeGroup}>Sluiten ✕</button></div>
        {detailNotice && <div className="notice">{detailNotice}</div>}
        {activeGroup.sourceOnly && activeGroup.sourceUrl && <div className="source-only-detail"><strong>Geen volledige fotoreeks gekoppeld</strong><span>De officiële bronvermelding blijft beschikbaar.</span><a href={activeGroup.sourceUrl} target="_blank" rel="noreferrer">Open officiële bronpagina ↗</a></div>}
         <div className="set-photo-grid">{visiblePhotos.map((item,index) => <article className="set-photo" key={item.id}>
           {item.thumbnailUrl && /^https:\/\//i.test(item.thumbnailUrl) ? (item.originalUrl && /^https:\/\//i.test(item.originalUrl) ? <a href={item.originalUrl} target="_blank" rel="noreferrer"><img src={item.thumbnailUrl} loading="lazy" alt={item.label || ("Foto " + (index+1))} onError={e => { e.currentTarget.style.visibility = "hidden"; }} /></a> : <div><img src={item.thumbnailUrl} loading="lazy" alt={item.label || ("Foto " + (index+1))} onError={e => { e.currentTarget.style.visibility = "hidden"; }} /></div>) : <div className="source-only-detail"><strong>{item.label || ("Foto " + (index+1))}</strong><span>Geen geldige preview-URL beschikbaar</span>{item.originalUrl && /^https:\/\//i.test(item.originalUrl) && <a href={item.originalUrl} target="_blank" rel="noreferrer">Open originele bronverwijzing ↗</a>}</div>}
           {item.thumbnailUrl && /^https:\/\//i.test(item.thumbnailUrl) && <div><span>Foto {index+1}</span>{item.originalUrl && /^https:\/\//i.test(item.originalUrl) ? <a href={item.originalUrl} target="_blank" rel="noreferrer">Open origineel ↗</a> : <span>Geen geldige originele URL beschikbaar</span>}</div>}
         </article>)}</div>
        {groupPhotos.length > photoLimit && <button className="load-more" onClick={() => setPhotoLimit(n => n + PHOTO_PAGE_SIZE)}>Toon volgende fotos</button>}
      </div>
    </div>}
    <footer><span>Index only · geen afbeeldingen gehost of gekopieerd · {catalog.manifest?.imageLinkValidation?.status === "PASS" ? catalog.manifest.imageLinkValidation.checkedUrlCount + " publieke links gecontroleerd" : catalog.manifest?.imageLinkValidation?.status === "FAIL" ? "Live linkcontrole: " + catalog.manifest.imageLinkValidation.failureCount + " afwijkingen" : "Live linkcontrole ontbreekt of is verouderd"}</span><a href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bekijk bronthread ↗</a></footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
