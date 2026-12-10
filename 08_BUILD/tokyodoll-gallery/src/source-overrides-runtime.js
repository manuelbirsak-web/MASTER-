import { sourceOverrideFor } from "./source-overrides.js";

function findTargetCard(card) {
  const title = card.querySelector(".set-title");
  if (!title) return null;
  const model = title.querySelector("strong")?.textContent || "";
  const setText = [...title.querySelectorAll("span")]
    .map(node => node.textContent || "")
    .find(text => /^\s*Set\s+/i.test(text));
  const set = setText ? setText.replace(/^\s*Set\s+/i, "").trim() : "";
  const override = sourceOverrideFor({ model, set });
  return override ? { override, title } : null;
}

function applyOverrides(root = document) {
  root.querySelectorAll(".set-card").forEach(card => {
    if (card.dataset.sourceOverrideApplied === "true") return;
    const target = findTargetCard(card);
    if (!target) return;

    card.dataset.sourceOverrideApplied = "true";
    const preview = card.querySelector(".set-preview");
    const lead = card.querySelector(".set-lead");
    const hint = target.title.querySelector("small:last-child");

    if (preview) {
      preview.querySelector("img")?.remove();
      let fallback = preview.querySelector(".source-only-preview");
      if (!fallback) {
        fallback = document.createElement("span");
        fallback.className = "source-only-preview";
        preview.prepend(fallback);
      }
      fallback.textContent = target.override.sourceLabel;
    }
    if (hint) hint.textContent = "Open werkende bronset ↗";
    if (lead) {
      lead.title = target.override.sourceLabel;
      lead.addEventListener("click", event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        window.open(target.override.sourceUrl, "_blank", "noopener,noreferrer");
      }, true);
    }
  });
}

const observer = new MutationObserver(() => applyOverrides());
observer.observe(document.documentElement, { childList: true, subtree: true });
applyOverrides();
