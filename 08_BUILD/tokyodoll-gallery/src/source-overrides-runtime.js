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

function showSourceFallback(preview, label) {
  if (!preview) return;
  preview.classList.add("girlsreleased-preview");
  let fallback = preview.querySelector(".source-only-preview");
  if (!fallback) {
    fallback = document.createElement("span");
    fallback.className = "source-only-preview";
    preview.prepend(fallback);
  }
  fallback.textContent = label || "GirlsReleased · TokyoDoll-archief";
}

function routeCardToSource(card, source, reason) {
  if (!card || card.dataset.sourceOverrideApplied === source.sourceUrl) return;
  card.dataset.sourceOverrideApplied = source.sourceUrl;
  const identity = cardIdentity(card);
  const preview = card.querySelector(".set-preview");
  const oldLead = card.querySelector(".set-lead");
  const hint = identity?.title.querySelector("small:last-child");

  if (preview) {
    // Keep a working catalog thumbnail. Only show the source fallback when no
    // thumbnail exists or the browser reports that the original image failed.
    if (!preview.querySelector("img")) showSourceFallback(preview, reason || source.sourceLabel);
    preview.classList.add("girlsreleased-preview");
    let badge = preview.querySelector(".girlsreleased-source-badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "girlsreleased-source-badge";
      preview.append(badge);
    }
    badge.textContent = "GirlsReleased";
  }
  if (hint) hint.textContent = "Open GirlsReleased-archief ↗";
  if (oldLead) {
    const lead = oldLead.cloneNode(true);
    oldLead.replaceWith(lead);
    lead.title = source.sourceLabel;
    lead.setAttribute("aria-label", source.sourceLabel);
    lead.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(source.sourceUrl);
    });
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

document.addEventListener("error", event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  const card = image.closest(".set-card");
  if (!card) return;
  const identity = cardIdentity(card);
  const source = identity ? sourceOverrideFor(identity) : null;
  const fallbackSource = source || SITE_FALLBACK;
  image.hidden = true;
  showSourceFallback(image.closest(".set-preview"), source?.sourceLabel || "Preview niet beschikbaar · open GirlsReleased-archief");
  routeCardToSource(card, fallbackSource, source?.sourceLabel || "Preview niet beschikbaar · open GirlsReleased-archief");
}, true);

const observer = new MutationObserver(() => applyKnownOverrides());
observer.observe(document.documentElement, { childList: true, subtree: true });
applyKnownOverrides();
