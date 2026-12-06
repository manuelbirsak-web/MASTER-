import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import ReviewQueue from "./ReviewQueue.jsx";
import { SOURCE_DIRECTORY } from "./source-directory.js";
import { collectionTypeFor } from "./collection-classification.js";
import { readPersonalLibrary, writePersonalLibrary, validateSourceLink } from "./personal-library.js";
import { cleanModelName, expectedPhotoCount, isPhotoItem, normalizeModelName, normalizeSetName, setIdentityKey } from "./set-identity.js";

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
  return [item.model, item.set, item.sourceCollectionLabel, item.label, item.id, item.postId, item.sourcePost].join(" ").toLocaleLowerCase("nl-NL").includes(needle);
}
function groupKey(model, setName, item = {}) {
  if (item.collectionOnly || item.sourceClassification === "model-only-collection") {
    return JSON.stringify([normalizeModelName(model), null, "model-only-collection", item.sourceCollectionLabel || ""]);
  }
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
    const classified = index.groups.map(group => ({ ...group, collectionType: group.collectionType || collectionTypeFor(group.firstItem || group) }));
    const collectionGroups = classified.filter(group => collection === "all" || group.collectionType === collection);
    const modelGroups = collectionGroups.filter(group => model === "all" || group.model === model);
    const filtered = modelGroups.filter(group =>
      (setName === "all" || group.set === setName) &&
      (!query.trim() || String(group.searchText || "").includes(query.trim().toLocaleLowerCase("nl-NL")))
    );
    return {
      manifest,
      groups: filtered,
      totalGroups: filtered.length,
      models: uniqueSorted(collectionGroups.map(group => group.model)),
      setOptions: uniqueSorted(modelGroups.filter(group => !group.collectionOnly).map(group => group.set)),
      oldSets: uniqueSorted(classified.filter(group => group.collectionType === "old" && !group.collectionOnly).map(group => group.set)),
      newSets: uniqueSorted(classified.filter(group => group.collectionType === "new" && !group.collectionOnly).map(group => group.set)),
      unclassifiedCount: Number(index.unclassifiedCount) || 0
    };
  }
  const groups = new Map();
  const models = new Set();
  const oldSets = new Set();
  const newSets = new Set();
  let unclassifiedCount = 0;

  for (const file of manifest.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const safeFile = String(file).replace(/^\/+/, "");
    if (safeFile.includes("..")) throw new Error("Ongeldig cataloguspad: " + file);
    const chunk = await fetchJson(new URL("/data/" + safeFile, window.location.origin), "Cataloguspagina " + file, signal);
    if (!Array.isArray(chunk.items)) throw new Error("Cataloguspagina bevat geen items: " + file);

    for (const item of chunk.items) {
      if (item.sourceClassification === "non-target") continue;
      if (item.sourceClassification === "model-only-collection" && item.model && item.sourceCollectionLabel) {
        const modelName = cleanModelName(item.model);
        const collectionType = collectionTypeFor(item);
        models.add(modelName);
        if (collection !== "all" && collectionType !== collection) continue;
        if (model !== "all" && normalizeModelName(modelName) !== normalizeModelName(model)) continue;
        const key = groupKey(item.model, null, item);
        let group = groups.get(key);
        if (!group) {
          group = { key, model: modelName, set: null, collectionOnly: true, collectionLabel: item.sourceCollectionLabel, collectionType, count: 0, firstItem: item, sourceOnly: false, sourceLinkKind: null, sourceUrl: null, pageFiles: [], queryMatch: false };
          groups.set(key, group);
        }
        group.count++;
        if (!group.pageFiles.includes(safeFile)) group.pageFiles.push(safeFile);
        if (itemMatches(item, query)) group.queryMatch = true;
        continue;
      }
      if (!item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review") { unclassifiedCount++; continue; }
      const modelName = cleanModelName(item.model);
      const setValue = normalizeSetName(item.set);
      models.add(modelName);
      const collectionType = collectionTypeFor(item);
      if (collection !== "all" && collectionType !== collection) continue;
      if (model !== "all" && normalizeModelName(modelName) !== normalizeModelName(model)) continue;
      (collectionType === "new" ? newSets : oldSets).add(setValue);
      if (setName !== "all" && setValue !== normalizeSetName(setName)) continue;

      const key = groupKey(item.model, item.set, item);
      let group = groups.get(key);
      if (!group) {
        group = { key, model: modelName, set: setValue, collectionType, count: 0, firstItem: item, sourceOnly: true, sourceLinkKind: null, sourceUrl: null, expectedPhotoCount: expectedPhotoCount(item), completeSet: false, previewOnly: false, pageFiles: [], queryMatch: false };
        groups.set(key, group);
      }
      if (collectionType === "new") group.collectionType = "new";
      const sourcePriority = { "source-post-link": 1, "official-source-link": 2 };
      if (sourcePriority[item.catalogKind] && sourcePriority[item.catalogKind] > (sourcePriority[group.sourceLinkKind] || 0)) {
        group.sourceLinkKind = item.catalogKind;
        group.sourceUrl = item.originalUrl || item.sourcePost || null;
      }
      const expected = expectedPhotoCount(item);
      if (expected && !group.expectedPhotoCount) group.expectedPhotoCount = expected;
      if (item.completeSet === true) group.completeSet = true;
      if (item.previewOnly === true) group.previewOnly = true;
      if (!group.pageFiles.includes(safeFile)) group.pageFiles.push(safeFile);
      if (isPhotoItem(item)) {
        group.count++;
        group.sourceOnly = false;
        if (!group.firstItem?.thumbnailUrl) group.firstItem = item;
      }
      if (itemMatches({ ...item, model: modelName, set: setValue }, query)) group.queryMatch = true;
    }
  }

  const filtered = [...groups.values()].map(group => {
    const complete = group.collectionOnly || group.completeSet || (group.expectedPhotoCount && group.count >= group.expectedPhotoCount);
    return {
      ...group,
      sourceOnly: group.collectionOnly ? false : group.count === 0,
      completeness: group.collectionOnly ? "available" : complete ? "complete" : group.count === 0 ? "missing" : group.previewOnly ? "preview" : (group.expectedPhotoCount && group.count < group.expectedPhotoCount) ? "partial" : "available"
    };
  }).filter(group => !query.trim() || group.queryMatch)
    .sort((a,b) => a.model.localeCompare(b.model, "nl") || String(a.set || a.collectionLabel).localeCompare(String(b.set || b.collectionLabel), "nl"));
  return {
    manifest,
    groups: filtered,
    totalGroups: filtered.length,
    models: uniqueSorted(models),
    setOptions: uniqueSorted([...groups.values()].filter(group => !group.collectionOnly).map(group => group.set)),
    oldSets: uniqueSorted(oldSets),
    newSets: uniqueSorted(newSets),
    unclassifiedCount
  };
}

async function loadGroupPhotos(group, signal) {
  const photos = [];
  for (const file of group.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const chunk = await fetchJson(new URL("/data/" + file, window.location.origin), "Fotopagina " + file, signal);
    for (const item of chunk.items) {
      if (group.collectionOnly
        ? (normalizeModelName(item.model) === normalizeModelName(group.model) && item.sourceClassification === "model-only-collection" && item.sourceCollectionLabel === group.collectionLabel)
        : (setIdentityKey(item) === group.key && (group.sourceOnly
          ? ["official-source-link", "source-post-link"].includes(item.catalogKind)
          : isPhotoItem(item)))) photos.push(item);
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
    const completenessNotice = group.completeness === "preview"
      ? `Alleen ${group.count} openbare voorbeeldfoto's beschikbaar${group.expectedPhotoCount ? `; de volledige set bevat ${group.expectedPhotoCount} foto's` : ""}.`
      : group.completeness === "partial"
        ? `${group.count} van de ${group.expectedPhotoCount} foto's beschikbaar; ${group.expectedPhotoCount - group.count} ontbreken in de geïndexeerde bron.`
        : "";
    setActiveGroup(group); setGroupPhotos([]); setPhotoLimit(PHOTO_PAGE_SIZE);
    setDetailNotice(group.collectionOnly ? "Bron vermeldt een modelcollectie zonder afzonderlijk setnummer." : group.sourceOnly ? (group.sourceLinkKind === "source-post-link" ? "Bronpostverwijzing zonder gekoppelde foto's." : "Officiële bronvermelding zonder gekoppelde foto's.") : (completenessNotice || "Foto's laden…"));
    try {
      const photos = await loadGroupPhotos(group);
      setGroupPhotos(photos);
      setDetailNotice(photos.length ? completenessNotice : "Geen foto's gevonden voor deze set.");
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
  const matchingGroups = favoritesOnly ? catalog.groups.filter(group => personalLibrary.favorites.includes(group.key)) : catalog.groups;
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
        {group.firstItem.thumbnailUrl ? <img src={group.firstItem.thumbnailUrl} loading="lazy" alt={"Eerste foto van " + group.model + (group.collectionOnly ? " collectie " + group.collectionLabel : " set " + group.set)} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-missing"); }} /> : <span className="source-only-preview">{group.collectionOnly ? "Modelcollectie zonder setnummer" : group.sourceLinkKind === "source-post-link" ? "ViperGirls-set · bronpost" : "Officiële setvermelding"}</span>}
        <span className="photo-count">{group.collectionOnly ? "Collectie · " + group.count + " foto's" : group.sourceOnly ? (group.sourceLinkKind === "source-post-link" ? "ViperGirls-bronpost" : "Officiële bron") : group.completeness === "preview" ? group.count + " voorbeeldfoto's" : group.completeness === "partial" ? group.count + "/" + group.expectedPhotoCount + " foto's" : group.count + " foto's"}</span>
      </span>
      <span className="set-title"><strong>{group.model}</strong><span>{group.collectionOnly ? "Collectie zonder setnummer · " + group.collectionLabel : "Set " + group.set}</span><small>{group.count > 0 ? "Bekijk fotoset ↗" : group.sourceLinkKind === "source-post-link" ? "Open bronpost ↗" : "Open officiële bron ↗"}</small></span>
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
      <p>Bekijk eerst één voorvertoning per model en set. Open een set of collectie om de overige foto's te bekijken.</p>
      <div className="stats">
        <div><strong>{(catalog.manifest?.itemCount || 0).toLocaleString("nl-NL")}</strong><span>geïndexeerde links</span></div>
        <div><strong>{catalog.models.length.toLocaleString("nl-NL")}</strong><span>modellen</span></div>
        <div><strong>{catalog.totalGroups.toLocaleString("nl-NL")}</strong><span>sets & collecties in selectie</span></div>
      </div>
    </section>
    <section className="filters" aria-label="Filters">
      <label>COLLECTIE
        <select value={collection} onChange={e => { setCollection(e.target.value); setModel("all"); setSetName("all"); setOldPage(0); setNewPage(0); closeGroup(); }}>
          <option value="new">Alleen nieuwe sets</option>
          <option value="old">Alleen oude sets</option>
          <option value="all">Alle sets</option>
        </select>
      </label>
      <label>MODEL
        <select value={model} onChange={e => { setModel(e.target.value); setSetName("all"); setOldPage(0); setNewPage(0); closeGroup(); }}>
          <option value="all">Alle modellen</option>
          {catalog.models.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <label>SET
        <select value={setName} onChange={e => { setSetName(e.target.value); setOldPage(0); setNewPage(0); closeGroup(); }}>
          <option value="all">Alle sets</option>
          {catalog.setOptions.map(x => <option key={x} value={x}>Set {x}</option>)}
        </select>
      </label>
      <label className="search-label">ZOEKEN
        <input value={query} onChange={e => { setQuery(e.target.value); setOldPage(0); setNewPage(0); closeGroup(); }} placeholder="Model, set of post…" />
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
      <p className="collection-note">Nieuwe officiële setvermeldingen. Gekoppelde fotosets openen rechtstreeks in de galerij; gedeeltelijke en preview-only reeksen worden met hun aantallen gemarkeerd.</p>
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
      {personalLibrary.favorites.length > 0 && <div className="favorite-summary"><strong>{personalLibrary.favorites.length} favoriete sets opgeslagen.</strong><span>Gebruik de favorietknop op een set of collectie om deze toe te voegen of te verwijderen.</span></div>}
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
    {activeGroup && <div className="set-overlay" role="dialog" aria-modal="true" aria-label={"Fotoreeks " + activeGroup.model + (activeGroup.collectionOnly ? " " + activeGroup.collectionLabel : " " + activeGroup.set)}>
      <div className="set-dialog">
        <div className="set-dialog-head"><div><strong>{activeGroup.model}</strong><span>{activeGroup.collectionOnly ? "Collectie zonder setnummer · " + activeGroup.collectionLabel : activeGroup.set ? "Set " + activeGroup.set : "Overige afbeeldingen"} · {activeGroup.sourceOnly ? (activeGroup.sourceLinkKind === "source-post-link" ? "ViperGirls-bronpost" : "officiële bronvermelding") : activeGroup.completeness === "preview" ? activeGroup.count + " voorbeeldfoto's" : activeGroup.completeness === "partial" ? activeGroup.count + "/" + activeGroup.expectedPhotoCount + " foto's" : activeGroup.count + " foto's"}</span></div><button className="close-set" onClick={closeGroup}>Sluiten ✕</button></div>
        {detailNotice && <div className="notice">{detailNotice}</div>}
        <div className="set-photo-grid">{visiblePhotos.map((item,index) => <article className="set-photo" key={item.id}>
          {item.thumbnailUrl ? <a href={item.originalUrl} target="_blank" rel="noreferrer"><img src={item.thumbnailUrl} loading="lazy" alt={item.label || ("Foto " + (index+1))} onError={e => { e.currentTarget.style.visibility = "hidden"; }} /></a> : <div className="source-only-detail"><strong>{item.label}</strong><span>{item.sourceId === "vipergirls-additional" ? "ViperGirls · post #" + item.postId : (item.contentType || "Bronvermelding")}</span><a href={item.originalUrl} target="_blank" rel="noreferrer">{item.sourceId === "vipergirls-additional" ? "Open oorspronkelijke bronpost ↗" : "Open officiële setpagina ↗"}</a></div>}
          {item.thumbnailUrl && <div><span>{activeGroup.completeness === "preview" ? "Voorbeeld " : "Foto "}{index+1}</span><a href={item.originalUrl} target="_blank" rel="noreferrer">Open origineel ↗</a></div>}
        </article>)}</div>
        {groupPhotos.length > photoLimit && <button className="load-more" onClick={() => setPhotoLimit(n => n + PHOTO_PAGE_SIZE)}>Toon volgende fotos</button>}
      </div>
    </div>}
    <footer><span>Index only · geen afbeeldingen gehost of gekopieerd</span><a href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bekijk bronthread ↗</a></footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
