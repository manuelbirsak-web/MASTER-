const form = document.querySelector("#search-form");
const queryInput = document.querySelector("#query");
const externalToggle = document.querySelector("#external-search");
const categorySelect = document.querySelector("#category");
const providerFilter = document.querySelector("#provider-filter");
const timeFilter = document.querySelector("#time-filter");
const languageFilter = document.querySelector("#language-filter");
const domainFilter = document.querySelector("#domain-filter");
const button = document.querySelector("#search-button");
const statusPanel = document.querySelector("#status-panel");
const statusText = document.querySelector("#status-text");
const resultsSection = document.querySelector("#results-section");
const resultsCount = document.querySelector("#results-count");
const resultsList = document.querySelector("#results-list");
const providerStatus = document.querySelector("#provider-status");
const privacyState = document.querySelector("#privacy-state");
const externalProviderOption = providerFilter.querySelector('option[value="external_provider"]');
function syncExternalProviderFilter() {
  externalProviderOption.disabled = !externalToggle.checked;
  if (externalProviderOption.disabled && providerFilter.value === "external_provider") providerFilter.value = "all";
}
externalToggle.addEventListener("change", syncExternalProviderFilter);
syncExternalProviderFilter();

function setStatus(message, error = false) {
  statusText.textContent = message;
  statusPanel.classList.toggle("error", error);
}

function addText(parent, tag, value, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = value || "";
  parent.append(node);
  return node;
}

function safeHttpUrl(value, httpsOnly = false) {
  if (typeof value !== "string" || !value) return null;
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (character === "\\" || code <= 32 || code === 127) return null;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (httpsOnly && parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    // Accessing port forces the browser URL parser to reject malformed ports.
    void parsed.port;
    return parsed.href;
  } catch (_) {
    return null;
  }
}
function renderProviders(providers) {
  providerStatus.replaceChildren();
  if (!Array.isArray(providers)) return;
  for (const provider of providers) {
    if (!provider || typeof provider !== "object") continue;
    const failed = provider.status !== "ok";
    addText(providerStatus, "span",
      provider.provider + (failed ? " unavailable" : " · " + provider.result_count + " results"),
      "provider-chip" + (failed ? " failed" : ""));
  }
}

function renderResults(data) {
  resultsList.replaceChildren();
  const results = Array.isArray(data.results) ? data.results.filter((item) => item && typeof item === "object") : [];
  resultsCount.textContent = results.length + (results.length === 1 ? " result" : " results");
  privacyState.textContent = data.external_queries_enabled ? "EXTERNAL SEARCH ENABLED" : "LOCAL INDEX ONLY";
  renderProviders(data.provider_status);

  if (!results.length) {
    addText(resultsList, "div", "No results yet. Index some approved sources or enable external search.", "empty");
    return;
  }

  for (const item of results) {
    const card = document.createElement("article");
    card.className = "result";
    const meta = document.createElement("div");
    meta.className = "result-top";
    addText(meta, "span", item.source === "first_party_index" ? "YOUR INDEX" : "EXTERNAL", "result-source");
    const provenance = Array.isArray(item.provenance_sources) ? item.provenance_sources : [{provider: item.provider || "unknown source"}];
    const providers = [...new Set(provenance.map((entry) => entry && typeof entry.provider === "string" ? entry.provider : "unknown source"))];
    addText(meta, "span", providers.join(" + "), "result-provider");
    card.append(meta);

    const safeResultUrl = safeHttpUrl(item.url);
    const heading = document.createElement("h3");
    if (safeResultUrl) {
      const link = document.createElement("a");
      link.href = safeResultUrl;
      link.rel = "noopener noreferrer";
      link.referrerPolicy = "no-referrer";
      link.textContent = item.title || safeResultUrl;
      heading.append(link);
    } else {
      heading.textContent = item.title || "Invalid result URL";
    }
    card.append(heading);

    if (safeResultUrl) {
      const url = document.createElement("a");
      url.className = "result-url";
      url.href = safeResultUrl;
      url.rel = "noopener noreferrer";
      url.referrerPolicy = "no-referrer";
      url.textContent = safeResultUrl;
      card.append(url);
    }

    if (item.media) {
      const details = [
        item.media.width && item.media.height ? item.media.width + " × " + item.media.height + " px" : "Dimensions unavailable",
        item.media.byte_size ? Math.round(item.media.byte_size / 1024) + " KiB" : "",
        item.media.mime_verified ? "MIME verified" : "Unverified"
      ].filter(Boolean).join(" · ");
      addText(card, "p", details + " · Original status not asserted", "media-details");

      // Remote media is never fetched automatically: loading a preview discloses
      // the visitor's IP to the image host, so require a deliberate click.
      const safePreviewUrl = safeHttpUrl(item.url, true);
      if (safePreviewUrl) {
        const previewButton = document.createElement("button");
        previewButton.type = "button";
        previewButton.className = "media-preview-button";
        previewButton.textContent = "Load image preview (contacts image host)";
        previewButton.addEventListener("click", () => {
          previewButton.disabled = true;
          const image = document.createElement("img");
          image.className = "media-preview";
          image.alt = item.title || "Search result image";
          image.loading = "lazy";
          image.decoding = "async";
          image.referrerPolicy = "no-referrer";
          image.addEventListener("error", () => {
            image.remove();
            previewButton.textContent = "Preview unavailable";
            previewButton.disabled = true;
          }, { once: true });
          image.src = safePreviewUrl;
          card.insertBefore(image, previewButton);
          previewButton.textContent = "Preview loaded";
        }, { once: true });
        card.append(previewButton);
      }
      const safeSourcePage = safeHttpUrl(item.source_page);
      if (safeSourcePage) {
        const source = document.createElement("a");
        source.className = "result-url";
        source.href = safeSourcePage;
        source.rel = "noopener noreferrer";
        source.referrerPolicy = "no-referrer";
        source.textContent = "Source page: " + safeSourcePage;
        card.append(source);
      }
    }
    if (item.snippet) addText(card, "p", item.snippet, "");
    resultsList.append(card);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = queryInput.value.trim();
  if (!query) return;
  button.disabled = true;
  button.querySelector("span").textContent = "Searching";
  setStatus(externalToggle.checked
    ? "Searching your index and forwarding the query to configured external providers…"
    : "Searching your local index. No external provider receives this query…");
  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      cache: "no-store",
      body: JSON.stringify({
        query,
        include_external: externalToggle.checked,
        category: categorySelect.value,
        filters: {
          provider: providerFilter.value,
          time_range: timeFilter.value,
          language: languageFilter.value.trim(),
          domain: domainFilter.value.trim()
        }
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Search request failed");
    resultsSection.hidden = false;
    renderResults(data);
    setStatus(data.partial
      ? "Partial results returned. One or more providers were unavailable."
      : "Search completed. Query history was not saved.");
  } catch (error) {
    setStatus(error.message || "Search failed.", true);
  } finally {
    button.disabled = false;
    button.querySelector("span").textContent = "Search";
  }
});
