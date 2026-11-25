import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const SOURCE_THREAD = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/";
const PAGE_SIZE = 60;

async function fetchJson(url, label, signal) {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store", signal });
  if (!response.ok) throw new Error(label + " (HTTP " + response.status + ")");
  const type = response.headers.get("content-type") || "";
  if (!type.includes("json")) throw new Error(label + " returned non-JSON content");
  return response.json();
}

// Scan one source chunk at a time. Never retain the full 81k-record catalog in
// mobile memory; only the current chunk and the requested 60 visible matches stay resident.
async function loadCatalog({ model, setName, query, page, signal }) {
  const manifest = await fetchJson(new URL("/data/catalog.json", window.location.origin), "Catalogusmanifest", signal);
  if (!Array.isArray(manifest.pageFiles) || manifest.pageFiles.length === 0) {
    if (Array.isArray(manifest.items)) {
      const all = manifest.items;
      const filtered = filterItems(all, model, setName, query);
      return {
        manifest, items: filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
        totalCount: filtered.length, models: uniqueSorted(all.map(x => x.model)),
        sets: uniqueSorted(all.filter(x => model === "all" || x.model === model).map(x => x.set))
      };
    }
    throw new Error("Catalogusmanifest bevat geen pagina-index.");
  }

  const models = new Set();
  const sets = new Set();
  const visible = [];
  const needle = query.trim().toLocaleLowerCase("nl-NL");
  const offset = page * PAGE_SIZE;
  let totalCount = 0;

  for (const file of manifest.pageFiles) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    const safeFile = String(file).replace(/^\/+/, "");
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
      if (totalCount >= offset && visible.length < PAGE_SIZE) visible.push(item);
      totalCount++;
    }
  }

  if (Number.isFinite(manifest.itemCount) && model === "all" && setName === "all" && !needle && totalCount !== manifest.itemCount) {
    throw new Error("Catalogus onvolledig: manifest verwacht " + manifest.itemCount.toLocaleString("nl-NL") + " items, maar " + totalCount.toLocaleString("nl-NL") + " zijn geladen.");
  }
  return { manifest, items: visible, totalCount, models: [...models].sort((a,b) => a.localeCompare(b, "nl")), sets: [...sets].sort((a,b) => a.localeCompare(b, "nl")) };
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a,b) => a.localeCompare(b, "nl"));
}
function filterItems(items, model, setName, query) {
  const needle = query.trim().toLocaleLowerCase("nl-NL");
  return items.filter(item => (model === "all" || item.model === model) &&
    (setName === "all" || item.set === setName) &&
    (!needle || [item.model, item.set, item.label, item.id, item.postId, item.sourcePost].join(" ").toLocaleLowerCase("nl-NL").includes(needle)));
}

function App() {
  const [catalog, setCatalog] = useState({ items: [], models: [], sets: [], totalCount: 0, manifest: null });
  const [model, setModel] = useState("all");
  const [setName, setSetName] = useState("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("Catalogus laden…");
  const [page, setPage] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const delay = window.setTimeout(() => {
      setNotice("Catalogus doorzoeken…");
      loadCatalog({ model, setName, query, page, signal: controller.signal }).then(data => {
        if (!controller.signal.aborted) {
          setCatalog(data);
          setNotice("");
          if (data.totalCount <= page * PAGE_SIZE && page > 0) setPage(Math.max(0, Math.ceil(data.totalCount / PAGE_SIZE) - 1));
        }
      }).catch(error => {
        if (!controller.signal.aborted && error.name !== "AbortError") {
          setNotice("Catalogus kon niet volledig worden geladen: " + error.message + ". Vernieuw de pagina; de brondata is behouden.");
        }
      });
    }, query ? 300 : 0);
    return () => { window.clearTimeout(delay); controller.abort(); };
  }, [model, setName, query, page]);

  const items = catalog.items;
  const models = catalog.models;
  const sets = catalog.sets;
  const pageCount = Math.max(1, Math.ceil(catalog.totalCount / PAGE_SIZE));
  const openOriginal = url => {
    if (url && /^https:\/\//i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
  };

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">TD</span><div><strong>TOKYODOLL</strong><small>GALLERY INDEX</small></div></div>
      <a className="source-link" href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bronthread <span>↗</span></a>
    </header>
    <section className="intro">
      <div className="eyebrow">SOURCE-BASED COLLECTION</div>
      <h1>TokyoDoll <em>Gallery</em></h1>
      <p>Doorzoek de collectie op model en set. Voorvertoningen zijn gescheiden van originele afbeeldingslinks.</p>
      <div className="stats">
        <div><strong>{(catalog.manifest?.itemCount || 0).toLocaleString("nl-NL")}</strong><span>geïndexeerde links</span></div>
        <div><strong>{(catalog.manifest?.modelCount || models.length).toLocaleString("nl-NL")}</strong><span>modellen</span></div>
        <div><strong>{(catalog.manifest?.setCount || sets.length).toLocaleString("nl-NL")}</strong><span>sets in collectie</span></div>
      </div>
    </section>
    <section className="filters" aria-label="Filters">
      <label>MODEL
        <select value={model} onChange={e => { setModel(e.target.value); setSetName("all"); setPage(0); }}>
          <option value="all">Alle modellen</option>
          {models.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <label>SET
        <select value={setName} onChange={e => { setSetName(e.target.value); setPage(0); }}>
          <option value="all">Alle sets</option>
          {sets.map(x => <option key={x} value={x}>Set {x}</option>)}
        </select>
      </label>
      <label className="search-label">ZOEKEN
        <input value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} placeholder="Model, set of post…" />
      </label>
    </section>
    {notice && <div className="notice" role="status">{notice}</div>}
    <div className="result-bar"><span>{catalog.totalCount.toLocaleString("nl-NL")} resultaten</span><span>{catalog.manifest ? "Pagina " + (page + 1) + " van " + pageCount : "Catalogus wordt voorbereid"}</span></div>
    {items.length === 0 ? <div className="empty"><strong>{notice ? "Catalogus wordt geladen" : "Geen resultaten"}</strong><span>{notice || "Pas de filters aan of wis je zoekopdracht."}</span></div> :
      <section className="gallery" aria-label="Galerij">
        {items.map(item => <article className="tile" key={item.id}>
          <button className="preview" onClick={() => openOriginal(item.originalUrl)} aria-label={"Open origineel: " + (item.label || item.id)}>
            <img src={item.thumbnailUrl} loading="lazy" alt={item.label || "Afbeeldingsvoorvertoning"} onError={e => { e.currentTarget.style.visibility = "hidden"; e.currentTarget.parentElement.classList.add("image-missing"); }} />
            <span className="open-icon">↗</span>
          </button>
          <div className="tile-meta">
            <strong>{item.model || "Onbekend model"}</strong>
            <span>Set {item.set || "Onbekend"}</span>
            <small>Pagina {item.sourcePage ?? "—"} · {item.sourceHost || "bron onbekend"}</small>
            <small>{item.originalKind === "image-viewer" ? "Viewerlink · direct bestand niet vastgesteld" : "Direct afbeeldingsbestand"}</small>
            <button className="text-action" onClick={() => openOriginal(item.originalUrl)}>{item.originalKind === "image-viewer" ? "Open afbeeldingsviewer ↗" : "Open origineel ↗"}</button>
          </div>
        </article>)}
      </section>}
    {catalog.totalCount > PAGE_SIZE && <nav className="pagination" aria-label="Paginering">
      <button disabled={page === 0 || !!notice} onClick={() => { setPage(0); window.scrollTo(0,0); }}>Eerste</button>
      <button disabled={page === 0 || !!notice} onClick={() => { setPage(p => p - 1); window.scrollTo(0,0); }}>Vorige</button>
      <span>{(page * PAGE_SIZE + 1).toLocaleString("nl-NL")}–{Math.min((page + 1) * PAGE_SIZE, catalog.totalCount).toLocaleString("nl-NL")} van {catalog.totalCount.toLocaleString("nl-NL")}</span>
      <button disabled={page + 1 >= pageCount || !!notice} onClick={() => { setPage(p => p + 1); window.scrollTo(0,0); }}>Volgende</button>
      <button disabled={page + 1 >= pageCount || !!notice} onClick={() => { setPage(pageCount - 1); window.scrollTo(0,0); }}>Laatste</button>
    </nav>}
    <footer><span>Index only · geen afbeeldingen gehost of gekopieerd</span><a href={(catalog.manifest && catalog.manifest.sourceThread) || SOURCE_THREAD} target="_blank" rel="noreferrer">Bekijk bronthread ↗</a></footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
