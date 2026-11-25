import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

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
  return [...new Set(values.filter(Boolean))].sort((a,b) => a.localeCompare(b, "nl"));
}
function itemMatches(item, query) {
  const needle = query.trim().toLocaleLowerCase("nl-NL");
  if (!needle) return true;
  return [item.model, item.set, item.label, item.id, item.postId, item.sourcePost].join(" ").toLocaleLowerCase("nl-NL").includes(needle);
}
function groupKey(model, setName) {
  return JSON.stringify([model, setName]);
}

// Build a compact set index. Image records are not retained in memory: each set
// keeps one lead image plus the source chunks needed to load its remaining photos on demand.
async function loadSetIndex({ model, setName, query, page, signal }) {
  const manifest = await fetchJson(new URL("/data/catalog.json", window.location.origin), "Catalogusmanifest", signal);
  if (!Array.isArray(manifest.pageFiles) || manifest.pageFiles.length === 0) {
    throw new Error("Catalogusmanifest bevat geen pagina-index.");
  }
  const groups = new Map();
  const models = new Set();
  const sets = new Set();
  let unclassifiedCount = 0;

  for (const file of manifest.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const safeFile = String(file).replace(/^\/+/, "");
    if (safeFile.includes("..")) throw new Error("Ongeldig cataloguspad: " + file);
    const chunk = await fetchJson(new URL("/data/" + safeFile, window.location.origin), "Cataloguspagina " + file, signal);
    if (!Array.isArray(chunk.items)) throw new Error("Cataloguspagina bevat geen items: " + file);

    for (const item of chunk.items) {
      if (!item.model || !item.set) { unclassifiedCount++; continue; }
      models.add(item.model);
      if (model !== "all" && item.model !== model) continue;
      sets.add(item.set);
      if (setName !== "all" && item.set !== setName) continue;

      const key = groupKey(item.model, item.set);
      let group = groups.get(key);
      if (!group) {
        group = { key, model: item.model, set: item.set, count: 0, firstItem: item, pageFiles: [], queryMatch: false };
        groups.set(key, group);
      }
      group.count++;
      if (!group.pageFiles.includes(safeFile)) group.pageFiles.push(safeFile);
      if (itemMatches(item, query)) group.queryMatch = true;
    }
  }

  const filtered = [...groups.values()]
    .filter(group => !query.trim() || group.queryMatch)
    .sort((a,b) => a.model.localeCompare(b.model, "nl") || a.set.localeCompare(b.set, "nl"));
  const offset = page * GROUP_PAGE_SIZE;
  return {
    manifest,
    groups: filtered.slice(offset, offset + GROUP_PAGE_SIZE),
    totalGroups: filtered.length,
    models: uniqueSorted(models),
    sets: uniqueSorted(sets),
    unclassifiedCount
  };
}

async function loadGroupPhotos(group, signal) {
  const photos = [];
  for (const file of group.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const chunk = await fetchJson(new URL("/data/" + file, window.location.origin), "Fotopagina " + file, signal);
    for (const item of chunk.items) {
      if (item.model === group.model && item.set === group.set) photos.push(item);
    }
  }
  return photos;
}

function App() {
  const [catalog, setCatalog] = useState({ groups: [], models: [], sets: [], totalGroups: 0, manifest: null, unclassifiedCount: 0 });
  const [model, setModel] = useState("all");
  const [setName, setSetName] = useState("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("Sets laden…");
  const [page, setPage] = useState(0);
  const [activeGroup, setActiveGroup] = useState(null);
  const [groupPhotos, setGroupPhotos] = useState([]);
  const [detailNotice, setDetailNotice] = useState("");
  const [expandedKey, setExpandedKey] = useState(null);
  const [expandedPhotos, setExpandedPhotos] = useState([]);
  const [expandedNotice, setExpandedNotice] = useState("");
  const [photoLimit, setPhotoLimit] = useState(PHOTO_PAGE_SIZE);

  useEffect(() => {
    const controller = new AbortController();
    const delay = window.setTimeout(() => {
      setNotice("Sets en modellen indexeren…");
      loadSetIndex({ model, setName, query, page, signal: controller.signal }).then(data => {
        if (!controller.signal.aborted) {
          setCatalog(data);
          setNotice("");
          if (data.totalGroups <= page * GROUP_PAGE_SIZE && page > 0) setPage(Math.max(0, Math.ceil(data.totalGroups / GROUP_PAGE_SIZE) - 1));
        }
      }).catch(error => {
        if (!controller.signal.aborted && error.name !== "AbortError") setNotice("Catalogus kon niet volledig worden geladen: " + error.message);
      });
    }, query ? 300 : 0);
    return () => { window.clearTimeout(delay); controller.abort(); };
  }, [model, setName, query, page]);

  const openOriginal = url => {
    if (url && /^https:\/\//i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
  };
  const toggleGroup = async group => {
    if (expandedKey === group.key) {
      setExpandedKey(null);
      setExpandedPhotos([]);
      setExpandedNotice("");
      return;
    }
    setExpandedKey(group.key);
    setExpandedPhotos([]);
    setPhotoLimit(PHOTO_PAGE_SIZE);
    setExpandedNotice("Foto's laden…");
    try {
      const photos = await loadGroupPhotos(group);
      setExpandedPhotos(photos);
      setExpandedNotice(photos.length ? "" : "Geen foto's gevonden voor deze set.");
    } catch (error) {
      setExpandedNotice("Foto's konden niet worden geladen: " + error.message);
    }
  };

  const groups = catalog.groups;
  const groupPageCount = Math.max(1, Math.ceil(catalog.totalGroups / GROUP_PAGE_SIZE));
  const visiblePhotos = expandedPhotos.slice(0, photoLimit);

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">TD</span><div><strong>TOKYODOLL</strong><small>GALLERY INDEX</small></div></div>
      <a className="source-link" href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bronthread <span>↗</span></a>
    </header>
    <section className="intro">
      <div className="eyebrow">SOURCE-BASED COLLECTION</div>
      <h1>TokyoDoll <em>Gallery</em></h1>
      <p>Bekijk eerst één voorvertoning per model en set. Open een set om de overige foto's te bekijken.</p>
      <div className="stats">
        <div><strong>{(catalog.manifest?.itemCount || 0).toLocaleString("nl-NL")}</strong><span>geïndexeerde links</span></div>
        <div><strong>{(catalog.manifest?.modelCount || catalog.models.length).toLocaleString("nl-NL")}</strong><span>modellen</span></div>
        <div><strong>{catalog.totalGroups.toLocaleString("nl-NL")}</strong><span>sets in selectie</span></div>
      </div>
    </section>
    <section className="filters" aria-label="Filters">
      <label>MODEL
        <select value={model} onChange={e => { setModel(e.target.value); setSetName("all"); setPage(0); setExpandedKey(null); }}>
          <option value="all">Alle modellen</option>
          {catalog.models.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <label>SET
        <select value={setName} onChange={e => { setSetName(e.target.value); setPage(0); setExpandedKey(null); }}>
          <option value="all">Alle sets</option>
          {catalog.sets.map(x => <option key={x} value={x}>Set {x}</option>)}
        </select>
      </label>
      <label className="search-label">ZOEKEN
        <input value={query} onChange={e => { setQuery(e.target.value); setPage(0); setExpandedKey(null); }} placeholder="Model, set of post…" />
      </label>
    </section>
    {notice && <div className="notice" role="status">{notice}</div>}
    {catalog.unclassifiedCount > 0 && <div className="result-bar"><span>{catalog.unclassifiedCount.toLocaleString("nl-NL")} links zonder herkende model-/setnaam worden niet als setkaart getoond.</span></div>}
    <div className="result-bar"><span>{catalog.totalGroups.toLocaleString("nl-NL")} sets</span><span>{catalog.totalGroups ? "Pagina " + (page + 1) + " van " + groupPageCount : "Geen sets"}</span></div>
    {groups.length === 0 ? <div className="empty"><strong>{notice ? "Sets worden geladen" : "Geen sets gevonden"}</strong><span>{notice || "Pas de filters aan of wis je zoekopdracht."}</span></div> :
      <section className="set-grid" aria-label="Sets">
        {groups.map(group => <article className={"set-card" + (expandedKey === group.key ? " expanded" : "")} key={group.key}>
          <button className="set-lead" onClick={() => toggleGroup(group)} aria-expanded={expandedKey === group.key}>
            <span className="set-preview">
              <img src={group.firstItem.thumbnailUrl} loading="lazy" alt={"Eerste foto van " + group.model + " set " + group.set} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-missing"); }} />
              <span className="photo-count">{group.count} foto's</span>
            </span>
            <span className="set-title"><strong>{group.model}</strong><span>Set {group.set}</span><small>{expandedKey === group.key ? "Set sluiten −" : "Bekijk alle foto's +"}</small></span>
          </button>
          {expandedKey === group.key && <div className="set-photos">
            {expandedNotice && <div className="notice" role="status">{expandedNotice}</div>}
            <div className="photo-grid">
              {visiblePhotos.map((item,index) => <article className="photo-tile" key={item.id}>
                <button className="photo-preview" onClick={() => openOriginal(item.originalUrl)} aria-label={"Open originele foto " + (index + 1)}>
                  <img src={item.thumbnailUrl} loading="lazy" alt={item.label || group.model + " set " + group.set + " foto " + (index + 1)} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-missing"); }} />
                </button>
                <button className="text-action" onClick={() => openOriginal(item.originalUrl)}>{item.originalKind === "image-viewer" ? "Open viewer ↗" : "Open origineel ↗"}</button>
              </article>)}
            </div>
            {expandedPhotos.length > photoLimit && <button className="load-more" onClick={() => setPhotoLimit(n => n + PHOTO_PAGE_SIZE)}>Toon volgende {Math.min(PHOTO_PAGE_SIZE, expandedPhotos.length - photoLimit)} foto's</button>}
            <div className="set-source"><a href={group.firstItem.sourcePost || SOURCE_THREAD} target="_blank" rel="noreferrer">Bronpost openen ↗</a></div>
          </div>}
        </article>)}
      </section>}
    {catalog.totalGroups > GROUP_PAGE_SIZE && <nav className="pagination" aria-label="Setpaginering">
      <button disabled={page === 0 || !!notice} onClick={() => { setPage(0); setExpandedKey(null); window.scrollTo(0,0); }}>Eerste</button>
      <button disabled={page === 0 || !!notice} onClick={() => { setPage(p => p - 1); setExpandedKey(null); window.scrollTo(0,0); }}>Vorige</button>
      <span>Sets {(page * GROUP_PAGE_SIZE + 1).toLocaleString("nl-NL")}–{Math.min((page + 1) * GROUP_PAGE_SIZE, catalog.totalGroups).toLocaleString("nl-NL")} van {catalog.totalGroups.toLocaleString("nl-NL")}</span>
      <button disabled={page + 1 >= groupPageCount || !!notice} onClick={() => { setPage(p => p + 1); setExpandedKey(null); window.scrollTo(0,0); }}>Volgende</button>
      <button disabled={page + 1 >= groupPageCount || !!notice} onClick={() => { setPage(groupPageCount - 1); setExpandedKey(null); window.scrollTo(0,0); }}>Laatste</button>
    </nav>}
    {activeGroup && <div className="set-overlay" role="dialog" aria-modal="true" aria-label={"Fotoreeks " + activeGroup.model + " " + activeGroup.set}>
      <div className="set-dialog">
        <div className="set-dialog-head"><div><strong>{activeGroup.model}</strong><span>{activeGroup.set ? "Set " + activeGroup.set : "Overige afbeeldingen"} · {groupPhotos.length || activeGroup.photoCount} foto's</span></div><button className="close-set" onClick={() => { setActiveGroup(null); setGroupPhotos([]); }}>Sluiten ✕</button></div>
        {detailNotice && <div className="notice">{detailNotice}</div>}
        <div className="set-photo-grid">{groupPhotos.map((item,index) => <article className="set-photo" key={item.id}>
          <a href={item.originalUrl} target="_blank" rel="noreferrer"><img src={item.thumbnailUrl} loading="lazy" alt={item.label || ("Foto " + (index+1))} onError={e => { e.currentTarget.style.visibility = "hidden"; }} /></a>
          <div><span>Foto {index+1}</span><a href={item.originalUrl} target="_blank" rel="noreferrer">Open origineel ↗</a></div>
        </article>)}</div>
      </div>
    </div>}
    <footer><span>Index only · geen afbeeldingen gehost of gekopieerd</span><a href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bekijk bronthread ↗</a></footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);function groupKey(item) {
  // A model+set is one gallery entry; unclassified items remain separated by source post.
  return item.model && item.set
    ? JSON.stringify([item.model, item.set])
    : JSON.stringify(["unclassified", item.sourcePost || item.id]);
}

async function loadCatalog({ model, setName, query, page, signal }) {
  const manifest = await fetchJson(new URL("/data/catalog.json", window.location.origin), "Catalogusmanifest", signal);
  if (!Array.isArray(manifest.pageFiles) || manifest.pageFiles.length === 0) {
    if (Array.isArray(manifest.items)) {
      const groups = groupItems(manifest.items, model, setName, query);
      return { manifest, groups: groups.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), totalCount: groups.length,
        models: uniqueSorted(manifest.items.map(x => x.model)),
        sets: uniqueSorted(manifest.items.filter(x => model === "all" || x.model === model).map(x => x.set)) };
    }
    throw new Error("Catalogusmanifest bevat geen pagina-index.");
  }

  const models = new Set();
  const sets = new Set();
  const groups = new Map();
  const needle = query.trim().toLocaleLowerCase("nl-NL");

  for (const file of manifest.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const safeFile = String(file).replace(/^\\/+/, "");
    if (safeFile.includes("..")) throw new Error("Ongeldig cataloguspad: " + file);
    const chunk = await fetchJson(new URL("/data/" + safeFile, window.location.origin), "Cataloguspagina " + file, signal);
    if (!Array.isArray(chunk.items)) throw new Error("Cataloguspagina bevat geen items: " + file);

    for (const item of chunk.items) {
      if (item.model) models.add(item.model);
      if (item.set && (model === "all" || item.model === model)) sets.add(item.set);
      if (model !== "all" && item.model !== model) continue;
      if (setName !== "all" && item.set !== setName) continue;
      if (needle) {
        const haystack = [item.model, item.set, item.label, item.id, item.postId, item.sourcePost].join(" ").toLocaleLowerCase("nl-NL");
        if (!haystack.includes(needle)) continue;
      }
      const key = groupKey(item);
      const existing = groups.get(key);
      if (existing) existing.photoCount++;
      else groups.set(key, { id: key, model: item.model || "Ongeclassificeerd", set: item.set || "",
        label: item.label || "", first: item, photoCount: 1 });
    }
  }

  const allGroups = [...groups.values()].sort((a,b) =>
    a.model.localeCompare(b.model, "nl") || a.set.localeCompare(b.set, "nl") ||
    String(a.first.sourcePage).localeCompare(String(b.first.sourcePage), "nl"));
  if (Number.isFinite(manifest.itemCount) && model === "all" && setName === "all" && !needle) {
    const actualPhotos = allGroups.reduce((sum, group) => sum + group.photoCount, 0);
    if (actualPhotos !== manifest.itemCount) throw new Error("Catalogus onvolledig: manifest verwacht " +
      manifest.itemCount.toLocaleString("nl-NL") + " foto's, maar " + actualPhotos.toLocaleString("nl-NL") + " zijn verwerkt.");
  }
  return { manifest, groups: allGroups.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    totalCount: allGroups.length, models: [...models].sort((a,b) => a.localeCompare(b, "nl")),
    sets: [...sets].sort((a,b) => a.localeCompare(b, "nl")) };
}

function groupItems(items, model, setName, query) {
  const groups = new Map();
  const needle = query.trim().toLocaleLowerCase("nl-NL");
  for (const item of items) {
    if (model !== "all" && item.model !== model) continue;
    if (setName !== "all" && item.set !== setName) continue;
    if (needle && ![item.model,item.set,item.label,item.id,item.postId,item.sourcePost].join(" ").toLocaleLowerCase("nl-NL").includes(needle)) continue;
    const key = groupKey(item), existing = groups.get(key);
    if (existing) existing.photoCount++;
    else groups.set(key,{id:key,model:item.model || "Ongeclassificeerd",set:item.set || "",label:item.label || "",first:item,photoCount:1});
  }
  return [...groups.values()].sort((a,b)=>a.model.localeCompare(b.model,"nl") || a.set.localeCompare(b.set,"nl"));
}

async function loadGroupPhotos(group, manifest, signal) {
  const photos = [];
  for (const file of manifest.pageFiles || []) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const safeFile = String(file).replace(/^\\/+/, "");
    if (safeFile.includes("..")) throw new Error("Ongeldig cataloguspad: " + file);
    const chunk = await fetchJson(new URL("/data/" + safeFile, window.location.origin), "Cataloguspagina " + file, signal);
    for (const item of chunk.items || []) if (groupKey(item) === group.id) photos.push(item);
  }
  return photos;
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a,b) => a.localeCompare(b, "nl"));
}
function itemMatches(item, query) {
  const needle = query.trim().toLocaleLowerCase("nl-NL");
  if (!needle) return true;
  return [item.model, item.set, item.label, item.id, item.postId, item.sourcePost].join(" ").toLocaleLowerCase("nl-NL").includes(needle);
}
function groupKey(model, setName) {
  return JSON.stringify([model, setName]);
}

// Build a compact set index. Image records are not retained in memory: each set
// keeps one lead image plus the source chunks needed to load its remaining photos on demand.
async function loadSetIndex({ model, setName, query, page, signal }) {
  const manifest = await fetchJson(new URL("/data/catalog.json", window.location.origin), "Catalogusmanifest", signal);
  if (!Array.isArray(manifest.pageFiles) || manifest.pageFiles.length === 0) {
    throw new Error("Catalogusmanifest bevat geen pagina-index.");
  }
  const groups = new Map();
  const models = new Set();
  const sets = new Set();
  let unclassifiedCount = 0;

  for (const file of manifest.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const safeFile = String(file).replace(/^\/+/, "");
    if (safeFile.includes("..")) throw new Error("Ongeldig cataloguspad: " + file);
    const chunk = await fetchJson(new URL("/data/" + safeFile, window.location.origin), "Cataloguspagina " + file, signal);
    if (!Array.isArray(chunk.items)) throw new Error("Cataloguspagina bevat geen items: " + file);

    for (const item of chunk.items) {
      if (!item.model || !item.set) { unclassifiedCount++; continue; }
      models.add(item.model);
      if (model !== "all" && item.model !== model) continue;
      sets.add(item.set);
      if (setName !== "all" && item.set !== setName) continue;

      const key = groupKey(item.model, item.set);
      let group = groups.get(key);
      if (!group) {
        group = { key, model: item.model, set: item.set, count: 0, firstItem: item, pageFiles: [], queryMatch: false };
        groups.set(key, group);
      }
      group.count++;
      if (!group.pageFiles.includes(safeFile)) group.pageFiles.push(safeFile);
      if (itemMatches(item, query)) group.queryMatch = true;
    }
  }

  const filtered = [...groups.values()]
    .filter(group => !query.trim() || group.queryMatch)
    .sort((a,b) => a.model.localeCompare(b.model, "nl") || a.set.localeCompare(b.set, "nl"));
  const offset = page * GROUP_PAGE_SIZE;
  return {
    manifest,
    groups: filtered.slice(offset, offset + GROUP_PAGE_SIZE),
    totalGroups: filtered.length,
    models: uniqueSorted(models),
    sets: uniqueSorted(sets),
    unclassifiedCount
  };
}

async function loadGroupPhotos(group, signal) {
  const photos = [];
  for (const file of group.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const chunk = await fetchJson(new URL("/data/" + file, window.location.origin), "Fotopagina " + file, signal);
    for (const item of chunk.items) {
      if (item.model === group.model && item.set === group.set) photos.push(item);
    }
  }
  return photos;
}

function App() {
  const [catalog, setCatalog] = useState({ groups: [], models: [], sets: [], totalGroups: 0, manifest: null, unclassifiedCount: 0 });
  const [model, setModel] = useState("all");
  const [setName, setSetName] = useState("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("Sets laden…");
  const [page, setPage] = useState(0);
  const [expandedKey, setExpandedKey] = useState(null);
  const [expandedPhotos, setExpandedPhotos] = useState([]);
  const [expandedNotice, setExpandedNotice] = useState("");
  const [photoLimit, setPhotoLimit] = useState(PHOTO_PAGE_SIZE);

  useEffect(() => {
    const controller = new AbortController();
    const delay = window.setTimeout(() => {
      setNotice("Sets en modellen indexeren…");
      loadSetIndex({ model, setName, query, page, signal: controller.signal }).then(data => {
        if (!controller.signal.aborted) {
          setCatalog(data);
          setNotice("");
          if (data.totalGroups <= page * GROUP_PAGE_SIZE && page > 0) setPage(Math.max(0, Math.ceil(data.totalGroups / GROUP_PAGE_SIZE) - 1));
        }
      }).catch(error => {
        if (!controller.signal.aborted && error.name !== "AbortError") setNotice("Catalogus kon niet volledig worden geladen: " + error.message);
      });
    }, query ? 300 : 0);
    return () => { window.clearTimeout(delay); controller.abort(); };
  }, [model, setName, query, page]);

  const openOriginal = url => {
    if (url && /^https:\/\//i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
  };
  const toggleGroup = async group => {
    if (expandedKey === group.key) {
      setExpandedKey(null);
      setExpandedPhotos([]);
      setExpandedNotice("");
      return;
    }
    setExpandedKey(group.key);
    setExpandedPhotos([]);
    setPhotoLimit(PHOTO_PAGE_SIZE);
    setExpandedNotice("Foto's laden…");
    try {
      const photos = await loadGroupPhotos(group);
      setExpandedPhotos(photos);
      setExpandedNotice(photos.length ? "" : "Geen foto's gevonden voor deze set.");
    } catch (error) {
      setExpandedNotice("Foto's konden niet worden geladen: " + error.message);
    }
  };

  const groups = catalog.groups;
  const groupPageCount = Math.max(1, Math.ceil(catalog.totalGroups / GROUP_PAGE_SIZE));
  const visiblePhotos = expandedPhotos.slice(0, photoLimit);

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">TD</span><div><strong>TOKYODOLL</strong><small>GALLERY INDEX</small></div></div>
      <a className="source-link" href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bronthread <span>↗</span></a>
    </header>
    <section className="intro">
      <div className="eyebrow">SOURCE-BASED COLLECTION</div>
      <h1>TokyoDoll <em>Gallery</em></h1>
      <p>Bekijk eerst één voorvertoning per model en set. Open een set om de overige foto's te bekijken.</p>
      <div className="stats">
        <div><strong>{(catalog.manifest?.itemCount || 0).toLocaleString("nl-NL")}</strong><span>geïndexeerde links</span></div>
        <div><strong>{(catalog.manifest?.modelCount || catalog.models.length).toLocaleString("nl-NL")}</strong><span>modellen</span></div>
        <div><strong>{catalog.totalGroups.toLocaleString("nl-NL")}</strong><span>sets in selectie</span></div>
      </div>
    </section>
    <section className="filters" aria-label="Filters">
      <label>MODEL
        <select value={model} onChange={e => { setModel(e.target.value); setSetName("all"); setPage(0); setExpandedKey(null); }}>
          <option value="all">Alle modellen</option>
          {catalog.models.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <label>SET
        <select value={setName} onChange={e => { setSetName(e.target.value); setPage(0); setExpandedKey(null); }}>
          <option value="all">Alle sets</option>
          {catalog.sets.map(x => <option key={x} value={x}>Set {x}</option>)}
        </select>
      </label>
      <label className="search-label">ZOEKEN
        <input value={query} onChange={e => { setQuery(e.target.value); setPage(0); setExpandedKey(null); }} placeholder="Model, set of post…" />
      </label>
    </section>
    {notice && <div className="notice" role="status">{notice}</div>}
    {catalog.unclassifiedCount > 0 && <div className="result-bar"><span>{catalog.unclassifiedCount.toLocaleString("nl-NL")} links zonder herkende model-/setnaam worden niet als setkaart getoond.</span></div>}
    <div className="result-bar"><span>{catalog.totalGroups.toLocaleString("nl-NL")} sets</span><span>{catalog.totalGroups ? "Pagina " + (page + 1) + " van " + groupPageCount : "Geen sets"}</span></div>
    {groups.length === 0 ? <div className="empty"><strong>{notice ? "Sets worden geladen" : "Geen sets gevonden"}</strong><span>{notice || "Pas de filters aan of wis je zoekopdracht."}</span></div> :
      <section className="set-grid" aria-label="Sets">
        {groups.map(group => <article className={"set-card" + (expandedKey === group.key ? " expanded" : "")} key={group.key}>
          <button className="set-lead" onClick={() => toggleGroup(group)} aria-expanded={expandedKey === group.key}>
            <span className="set-preview">
              <img src={group.firstItem.thumbnailUrl} loading="lazy" alt={"Eerste foto van " + group.model + " set " + group.set} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-missing"); }} />
              <span className="photo-count">{group.count} foto's</span>
            </span>
            <span className="set-title"><strong>{group.model}</strong><span>Set {group.set}</span><small>{expandedKey === group.key ? "Set sluiten −" : "Bekijk alle foto's +"}</small></span>
          </button>
          {expandedKey === group.key && <div className="set-photos">
            {expandedNotice && <div className="notice" role="status">{expandedNotice}</div>}
            <div className="photo-grid">
              {visiblePhotos.map((item,index) => <article className="photo-tile" key={item.id}>
                <button className="photo-preview" onClick={() => openOriginal(item.originalUrl)} aria-label={"Open originele foto " + (index + 1)}>
                  <img src={item.thumbnailUrl} loading="lazy" alt={item.label || group.model + " set " + group.set + " foto " + (index + 1)} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-missing"); }} />
                </button>
                <button className="text-action" onClick={() => openOriginal(item.originalUrl)}>{item.originalKind === "image-viewer" ? "Open viewer ↗" : "Open origineel ↗"}</button>
              </article>)}
            </div>
            {expandedPhotos.length > photoLimit && <button className="load-more" onClick={() => setPhotoLimit(n => n + PHOTO_PAGE_SIZE)}>Toon volgende {Math.min(PHOTO_PAGE_SIZE, expandedPhotos.length - photoLimit)} foto's</button>}
            <div className="set-source"><a href={group.firstItem.sourcePost || SOURCE_THREAD} target="_blank" rel="noreferrer">Bronpost openen ↗</a></div>
          </div>}
        </article>)}
      </section>}
    {catalog.totalGroups > GROUP_PAGE_SIZE && <nav className="pagination" aria-label="Setpaginering">
      <button disabled={page === 0 || !!notice} onClick={() => { setPage(0); setExpandedKey(null); window.scrollTo(0,0); }}>Eerste</button>
      <button disabled={page === 0 || !!notice} onClick={() => { setPage(p => p - 1); setExpandedKey(null); window.scrollTo(0,0); }}>Vorige</button>
      <span>Sets {(page * GROUP_PAGE_SIZE + 1).toLocaleString("nl-NL")}–{Math.min((page + 1) * GROUP_PAGE_SIZE, catalog.totalGroups).toLocaleString("nl-NL")} van {catalog.totalGroups.toLocaleString("nl-NL")}</span>
      <button disabled={page + 1 >= groupPageCount || !!notice} onClick={() => { setPage(p => p + 1); setExpandedKey(null); window.scrollTo(0,0); }}>Volgende</button>
      <button disabled={page + 1 >= groupPageCount || !!notice} onClick={() => { setPage(groupPageCount - 1); setExpandedKey(null); window.scrollTo(0,0); }}>Laatste</button>
    </nav>}
    <footer><span>Index only · geen afbeeldingen gehost of gekopieerd</span><a href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bekijk bronthread ↗</a></footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
