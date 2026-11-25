import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const EMPTY_CATALOG = {
  sourceThread: "https://vipergirls.to/threads/6853166-Tokyo-Doll-my-collection/",
  items: []
};

function App() {
  const [catalog, setCatalog] = useState(EMPTY_CATALOG);
  const [model, setModel] = useState("all");
  const [setName, setSetName] = useState("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  React.useEffect(() => {
    let cancelled = false;
    async function loadCatalog() {
      const manifestUrl = new URL("./data/catalog.json", window.location.href);
      const response = await fetch(manifestUrl);
      if (!response.ok) throw new Error("catalog manifest not deployed");
      const manifest = await response.json();

      // Chunked manifest keeps individual static assets small on Cloudflare Pages.
      if (Array.isArray(manifest.pageFiles)) {
        const pageResponses = await Promise.all(manifest.pageFiles.map(async file => {
          const pageUrl = new URL(file, manifestUrl);
          const pageResponse = await fetch(pageUrl);
          if (!pageResponse.ok) throw new Error(`catalog page unavailable: ${file}`);
          return pageResponse.json();
        }));
        const items = pageResponses.flatMap(page => Array.isArray(page.items) ? page.items : []);
        if (!cancelled) {
          setCatalog({ ...manifest, items });
          setNotice("");
        }
        return;
      }

      // Backward compatibility for a legacy single-file catalog.
      if (!cancelled) {
        setCatalog(manifest);
        setNotice("");
      }
    }
    loadCatalog().catch(() => {
      if (!cancelled) setNotice("Catalogus nog niet beschikbaar. De bronindex wordt opgebouwd.");
    });
    return () => { cancelled = true; };
  }, []);

  const items = catalog.items || [];
  const models = useMemo(() => [...new Set(items.map(x => x.model).filter(Boolean))].sort(), [items]);
  const sets = useMemo(() => [...new Set(items.filter(x => model === "all" || x.model === model).map(x => x.set).filter(Boolean))].sort(), [items, model]);
  const filtered = useMemo(() => items.filter(item => {
    if (model !== "all" && item.model !== model) return false;
    if (setName !== "all" && item.set !== setName) return false;
    const haystack = [item.model, item.set, item.label, item.id, item.postId, item.sourcePost].join(" ").toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [items, model, setName, query]);

  const openOriginal = (url) => {
    if (!url || !/^https:\/\//i.test(url)) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">TD</span><div><strong>TOKYODOLL</strong><small>GALLERY INDEX</small></div></div>
      <a className="source-link" href={catalog.sourceThread || EMPTY_CATALOG.sourceThread} target="_blank" rel="noreferrer">Bronthread <span>↗</span></a>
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

    {notice && <div className="notice">{notice}</div>}
    <div className="result-bar"><span>{filtered.length.toLocaleString("nl-NL")} resultaten</span><span>Exacte afbeeldingsbestemming wordt geopend</span></div>

    {filtered.length === 0 ? <div className="empty"><strong>Geen resultaten</strong><span>Pas de filters aan of voer de crawler uit voor meer data.</span></div> :
      <section className="gallery" aria-label="Galerij">
        {filtered.map(item => <article className="tile" key={item.id}>
          <button className="preview" onClick={() => openOriginal(item.originalUrl)} aria-label={`Open origineel: ${item.label}`}>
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
      </section>
    }

    <footer>
      <span>Index only · geen afbeeldingen gehost of gekopieerd</span>
      <a href={catalog.sourceThread || EMPTY_CATALOG.sourceThread} target="_blank" rel="noreferrer">Bekijk bronthread ↗</a>
    </footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
