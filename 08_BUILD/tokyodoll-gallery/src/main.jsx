import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const SOURCE_THREAD = "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/";
const PAGE_SIZE = 60;

async function fetchJson(url, label) {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store" });
  if (!response.ok) throw new Error(label + " (HTTP " + response.status + ")");
  const type = response.headers.get("content-type") || "";
  if (!type.includes("json")) throw new Error(label + " returned non-JSON content");
  return response.json();
}

async function loadCatalog() {
  // Use origin-root URLs: relative resolution against nested preview paths can silently
  // point at the wrong directory on Pages aliases.
  const manifest = await fetchJson(new URL("/data/catalog.json", window.location.origin), "Catalogusmanifest");
  if (!Array.isArray(manifest.pageFiles) || manifest.pageFiles.length === 0) {
    if (Array.isArray(manifest.items)) return { ...manifest, items: manifest.items };
    throw new Error("Catalogusmanifest bevat geen pagina-index.");
  }

  const pages = [];
  // Bound concurrency for mobile memory/network stability while preserving all chunks.
  for (let i = 0; i < manifest.pageFiles.length; i += 4) {
    const batch = manifest.pageFiles.slice(i, i + 4);
    const loaded = await Promise.all(batch.map(async file => {
      const safeFile = String(file).replace(/^\/+/, "");
      if (safeFile.includes("..")) throw new Error("Ongeldig cataloguspad: " + file);
      const page = await fetchJson(new URL("/data/" + safeFile, window.location.origin), "Cataloguspagina " + file);
      if (!Array.isArray(page.items)) throw new Error("Cataloguspagina bevat geen items: " + file);
      return page.items;
    }));
    pages.push(...loaded);
  }
  const items = pages.flat();
  if (Number.isFinite(manifest.itemCount) && items.length !== manifest.itemCount) {
    throw new Error("Catalogus onvolledig: manifest verwacht " + manifest.itemCount.toLocaleString("nl-NL") + " items, maar " + items.length.toLocaleString("nl-NL") + " zijn geladen.");
  }
  return { ...manifest, items };
}

function App() {
  const [catalog, setCatalog] = useState({ items: [], sourceThread: SOURCE_THREAD });
  const [model, setModel] = useState("all");
  const [setName, setSetName] = useState("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("Catalogus laden…");
  const [page, setPage] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadCatalog().then(data => {
      if (!cancelled) {
        setCatalog(data);
        setNotice("");
      }
    }).catch(error => {
      if (!cancelled) setNotice("Catalogus kon niet volledig worden geladen: " + error.message + ". Vernieuw de pagina; de brondata is behouden.");
    });
    return () => { cancelled = true; };
  }, []);

  const items = catalog.items || [];
  const models = useMemo(() => [...new Set(items.map(x => x.model).filter(Boolean))].sort((a,b) => a.localeCompare(b, "nl")), [items]);
  const sets = useMemo(() => [...new Set(items.filter(x => model === "all" || x.model === model).map(x => x.set).filter(Boolean))].sort((a,b) => a.localeCompare(b, "nl")), [items, model]);
  const filtered = useMemo(() => items.filter(item => {
    if (model !== "all" && item.model !== model) return false;
    if (setName !== "all" && item.set !== setName) return false;
    const haystack = [item.model, item.set, item.label, item.id, item.postId, item.sourcePost].join(" ").toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [items, model, setName, query]);

  useEffect(() => { setPage(0); }, [model, setName, query]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const openOriginal = url => {
    if (url && /^https:\/\//i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
  };

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">TD</span><div><strong>TOKYODOLL</strong><small>GALLERY INDEX</small></div></div>
      <a className="source-link" href={catalog.sourceThread || SOURCE_THREAD} target="_blank" rel="noreferrer">Bronthread <span>↗</span></a>
    </header>
    <section className="intro">
      <div className="eyebrow">SOURCE-BASED COLLECTION</div>
      <h1>TokyoDoll <em>Gallery</em></h1>
      <p>Doorzoek de collectie op model en set. Voorvertoningen zijn gescheiden van originele afbeeldingslinks.</p>
      <div className="stats">
        <div><strong>{items.length.toLocaleString("nl-NL")}</strong><span>geïndexeerde links</span></div>
        <div><strong>{models.length.toLocaleString("nl-NL")}</strong><span>modellen</span></div>
        <div><strong>{sets.length.toLocaleString("nl-NL")}</strong><span>sets in selectie</span></div>
      </div>
    </section>
    <section className="filters" aria-label="Filters">
      <label>MODEL
        <select value={model} onChange={e => { setModel(e.target.value); setSetName("all"); }}>
          <option value="all">Alle modellen</option>
          {models.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <label>SET
        <select value={setName} onChange={e => setSetName(e.target.value)}>
          <option value="all">Alle sets</option>
          {sets.map(x => <option key={x} value={x}>Set {x}</option>)}
        </select>
      </label>
      <label className="search-label">ZOEKEN
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Model, set of post…" />
      </label>
    </section>
    {notice && <div className="notice" role="status">{notice}</div>}
    <div className="result-bar"><span>{filtered.length.toLocaleString("nl-NL")} resultaten</span><span>{items.length ? "Pagina " + (page + 1) + " van " + pageCount : "Originele afbeeldingsbestemming wordt geopend"}</span></div>
    {visibleItems.length === 0 ? <div className="empty"><strong>{notice ? "Catalogus wordt geladen" : "Geen resultaten"}</strong><span>{notice || "Pas de filters aan of wis je zoekopdracht."}</span></div> :
      <section className="gallery" aria-label="Galerij">
        {visibleItems.map(item => <article className="tile" key={item.id}>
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
    {filtered.length > PAGE_SIZE && <nav className="pagination" aria-label="Paginering">
      <button disabled={page === 0} onClick={() => { setPage(0); window.scrollTo(0,0); }}>Eerste</button>
      <button disabled={page === 0} onClick={() => { setPage(p => p - 1); window.scrollTo(0,0); }}>Vorige</button>
      <span>{(page * PAGE_SIZE + 1).toLocaleString("nl-NL")}–{Math.min((page + 1) * PAGE_SIZE, filtered.length).toLocaleString("nl-NL")} van {filtered.length.toLocaleString("nl-NL")}</span>
      <button disabled={page + 1 >= pageCount} onClick={() => { setPage(p => p + 1); window.scrollTo(0,0); }}>Volgende</button>
      <button disabled={page + 1 >= pageCount} onClick={() => { setPage(pageCount - 1); window.scrollTo(0,0); }}>Laatste</button>
    </nav>}
    <footer><span>Index only · geen afbeeldingen gehost of gekopieerd</span><a href={catalog.sourceThread || SOURCE_THREAD} target="_blank" rel="noreferrer">Bekijk bronthread ↗</a></footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
