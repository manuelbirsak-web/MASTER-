import { SITE_FALLBACK, sourceOverrideFor } from "./source-overrides.js";

function cardIdentity(card) {
  const title = card.querySelector(".set-title");
  if (!title) return null;
  const model = title.querySelector("strong")?.textContent || "";
  const setText = [...title.querySelectorAll("span")]
    .map(node => node.textContent || "")
    .find(text => /^\s*Set\s+/i.test(text));
  const set = setText ? setText.replace(/^\s*Set\s+/i, "").trim() : "";
  return { model, set, title };
}

function routeCardToSource(card, source, reason) {
  if (!card || card.dataset.sourceOverrideApplied === source.sourceUrl) return;
  card.dataset.sourceOverrideApplied = source.sourceUrl;
  const identity = cardIdentity(card);
  const preview = card.querySelector(".set-preview");
  const lead = card.querySelector(".set-lead");
  const hint = identity?.title.querySelector("small:last-child");

  if (preview) {
    preview.querySelector("img")?.remove();
    let fallback = preview.querySelector(".source-only-preview");
    if (!fallback) {
      fallback = document.createElement("span");
      fallback.className = "source-only-preview";
      preview.prepend(fallback);
    }
    fallback.textContent = reason || source.sourceLabel;
  }
  if (hint) hint.textContent = "Zoek set in werkend bronarchief ↗";
  if (lead) {
    lead.title = source.sourceLabel;
    lead.addEventListener("click", event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.open(source.sourceUrl, "_blank", "noopener,noreferrer");
    }, true);
  }
}

function applyKnownOverrides(root = document) {
  root.querySelectorAll(".set-card").forEach(card => {
    const identity = cardIdentity(card);
    if (!identity) return;
    const override = sourceOverrideFor(identity);
    if (override) routeCardToSource(card, override, override.sourceLabel);
  });
}

// Any card whose imported thumbnail fails is redirected to the working TokyoDoll
// archive instead of leaving a broken-image cross. The original catalogue counts
// and metadata remain unchanged.
document.addEventListener("error", event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  const card = image.closest(".set-card");
  if (card) routeCardToSource(card, SITE_FALLBACK, "Preview niet beschikbaar · open bronarchief");
}, true);

const observer = new MutationObserver(() => applyKnownOverrides());
observer.observe(document.documentElement, { childList: true, subtree: true });
applyKnownOverrides();
