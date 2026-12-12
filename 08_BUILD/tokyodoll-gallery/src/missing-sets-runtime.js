const DATA_URL = "/data/verified-missing-sets.json";

function createCard(item) {
  const article = document.createElement("article");
  article.className = "set-card expanded staged-expansion";
  article.dataset.verifiedMissingSet = item.id;

  const lead = document.createElement("button");
  lead.type = "button";
  lead.className = "set-lead";
  lead.title = "Open bronarchief voor uitbreiding";
  lead.addEventListener("click", () => window.open(item.sourceUrl, "_blank", "noopener,noreferrer"));

  const preview = document.createElement("span");
  preview.className = "set-preview image-missing";
  const fallback = document.createElement("span");
  fallback.className = "source-only-preview";
  fallback.textContent = "Uitbreiding in wachtrij";
  const count = document.createElement("span");
  count.className = "photo-count";
  count.textContent = "Bronset · metadata onvolledig";
  preview.append(fallback, count);

  const title = document.createElement("span");
  title.className = "set-title";
  const model = document.createElement("strong");
  model.textContent = item.model;
  const set = document.createElement("span");
  set.textContent = `Set ${item.set}`;
  const expansion = document.createElement("small");
  expansion.className = "expansion-label";
  expansion.textContent = "Toegevoegd voor uitbreiding · bronidentiteit geverifieerd";
  const hint = document.createElement("small");
  hint.textContent = "Open bronarchief ↗";
  title.append(model, set, expansion, hint);

  lead.append(preview, title);
  article.append(lead);
  return article;
}

async function addMissingSets() {
  if (document.querySelector("[data-missing-sets-loaded='true']")) return;
  const grid = document.querySelector(".collection-section .set-grid");
  if (!grid) return;

  let payload;
  try {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) return;
    payload = await response.json();
  } catch {
    return;
  }

  const existing = new Set(
    [...document.querySelectorAll(".set-card .set-title")].map(title => {
      const model = title.querySelector("strong")?.textContent?.trim().toLocaleLowerCase("nl-NL") || "";
      const set = [...title.querySelectorAll("span")].map(node => node.textContent || "").find(text => /^\s*Set\s+/i.test(text))?.replace(/^\s*Set\s+/i, "").trim().toLocaleLowerCase("nl-NL") || "";
      return `${model}::${set}`;
    })
  );

  for (const item of payload.items || []) {
    const key = `${String(item.model).trim().toLocaleLowerCase("nl-NL")}::${String(item.set).trim().toLocaleLowerCase("nl-NL")}`;
    if (!existing.has(key)) grid.append(createCard(item));
  }
  grid.dataset.missingSetsLoaded = "true";
}

const observer = new MutationObserver(() => addMissingSets());
observer.observe(document.documentElement, { childList: true, subtree: true });
addMissingSets();
