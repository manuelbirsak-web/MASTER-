import React, { useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 40;

async function readJson(url, signal) {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store", signal });
  if (!response.ok) throw new Error("Catalogusbestand niet beschikbaar (HTTP " + response.status + ")");
  const type = response.headers.get("content-type") || "";
  if (!type.includes("json")) throw new Error("Catalogusbestand bevat geen JSON");
  return response.json();
}

function reviewReason(item) {
  const reasons = [];
  if (!item.model || !item.set) reasons.push("Model- of setidentificatie ontbreekt");
  if (item.metadataConflict) reasons.push("Bronnen bevatten tegenstrijdige model-/setmetadata");
  if (item.extractionStatus === "needs-review") reasons.push("Automatische classificatie niet bevestigd");
  return reasons.length ? [...new Set(reasons)].join(" · ") : "Handmatige controle vereist";
}

export default function ReviewQueue({ manifest }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("Beoordelingswachtrij wordt geladen…");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!manifest?.pageFiles?.length) return;
    const controller = new AbortController();
    (async () => {
      try {
        const queue = [];
        let approvedIds = new Set();
        if (manifest.approvalFile) {
          const safeApprovalFile = String(manifest.approvalFile).replace(/^\/+/, "");
          if (safeApprovalFile.includes("..") || !safeApprovalFile.endsWith(".json")) throw new Error("Ongeldig goedkeuringsbestand");
          const approvals = await readJson(new URL("/data/" + safeApprovalFile, window.location.origin), controller.signal);
          if (!Array.isArray(approvals.approvedIds)) throw new Error("Ongeldig goedkeuringsbestand");
          approvedIds = new Set(approvals.approvedIds);
        }
        for (const file of manifest.pageFiles) {
          if (controller.signal.aborted) return;
          const safeFile = String(file).replace(/^\/+/, "");
          if (safeFile.includes("..")) throw new Error("Ongeldig cataloguspad");
          const chunk = await readJson(new URL("/data/" + safeFile, window.location.origin), controller.signal);
          if (!Array.isArray(chunk.items)) throw new Error("Ongeldige cataloguspagina");
          for (const item of chunk.items) {
            if (item.id && approvedIds.has(item.id)) continue;
            if (item.sourceClassification === "model-only-collection" || item.sourceClassification === "non-target") continue;
            if (!item.model || !item.set || item.metadataConflict || item.extractionStatus === "needs-review") {
              queue.push({ ...item, reviewReason: reviewReason(item) });
            }
          }
        }
        if (!controller.signal.aborted) {
          setItems(queue);
          setStatus(queue.length ? "" : "Geen items wachten op beoordeling.");
        }
      } catch (error) {
        if (!controller.signal.aborted) setStatus("Beoordelingswachtrij kon niet volledig worden geladen: " + error.message);
      }
    })();
    return () => controller.abort();
  }, [manifest?.generatedAt]);

  const visible = useMemo(() => items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), [items, page]);
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));

  return <section className="review-queue" aria-label="Beoordelingswachtrij">
    <div className="review-heading">
      <div><strong>Ter beoordeling</strong><span>{items.length.toLocaleString("nl-NL")} items · niet opgenomen in de hoofdcollectie</span></div>
      <button type="button" onClick={() => setExpanded(value => !value)}>{expanded ? "Verbergen" : "Beoordelen"}</button>
    </div>
    {expanded && <>
      {status && <p className="review-status" role="status">{status}</p>}
      {visible.length > 0 && <div className="review-list">
        {visible.map((item, index) => <article className="review-item" key={item.id || item.originalUrl}>
          <div className="review-item-top"><strong>{item.label || "Ongeclassificeerd item"}</strong><span>{(page * PAGE_SIZE + index + 1).toLocaleString("nl-NL")}</span></div>
          <p>{item.reviewReason}</p>
          <dl>
            <div><dt>Model</dt><dd>{item.model || "Niet vastgesteld"}</dd></div>
            <div><dt>Set</dt><dd>{item.set || "Niet vastgesteld"}</dd></div>
            <div><dt>Bronhost</dt><dd>{item.sourceHost || "Onbekend"}</dd></div>
            <div><dt>Bronpagina</dt><dd>{item.sourcePage ?? "Onbekend"}</dd></div>
            <div><dt>Post-ID</dt><dd>{item.postId || "Niet beschikbaar"}</dd></div>
          </dl>
          {item.sourcePost && /^https:\/\//i.test(item.sourcePost) && <a href={item.sourcePost} target="_blank" rel="noreferrer">Bronpost openen voor handmatige controle ↗</a>}
          <small>Niet gepubliceerd · geen preview of directe afbeeldingslink</small>
        </article>)}
      </div>}
      {items.length > PAGE_SIZE && <nav className="review-pagination" aria-label="Beoordelingspaginering">
        <button disabled={page === 0} onClick={() => setPage(value => value - 1)}>Vorige</button>
        <span>Pagina {page + 1} van {pageCount}</span>
        <button disabled={page + 1 >= pageCount} onClick={() => setPage(value => value + 1)}>Volgende</button>
      </nav>}
    </>}
  </section>;
}
