const form = document.querySelector("#search-form");
const queryInput = document.querySelector("#query");
const externalToggle = document.querySelector("#external-search");
const categorySelect = document.querySelector("#category");
const button = document.querySelector("#search-button");
const statusPanel = document.querySelector("#status-panel");
const statusText = document.querySelector("#status-text");
const resultsSection = document.querySelector("#results-section");
const resultsCount = document.querySelector("#results-count");
const resultsList = document.querySelector("#results-list");
const providerStatus = document.querySelector("#provider-status");
const privacyState = document.querySelector("#privacy-state");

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

function safeHttpUrl(value, httpsOnly = false) {\n  if (typeof value !== "string" || !value || /[\\s\\u0000-\\u001f\\u007f\\\\]/.test(value)) return null;\n  try {\n    const parsed = new URL(value);\n    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;\n    if (httpsOnly && parsed.protocol !== "https:") return null;\n    if (parsed.username || parsed.password) return null;\n    // Accessing port forces the browser URL parser to reject malformed ports.\n    void parsed.port;\n    return parsed.href;\n  } catch (_) {\n    return null;\n  }\n}\nfunction renderProviders(providers) {
  providerStatus.replaceChildren();
  if (!Array.isArray(providers)) return;\n  for (const provider of providers) {\n    if (!provider || typeof provider !== "object") continue;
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
    addText(meta, "span", item.provider || "unknown source", "result-provider");
    card.append(meta);

    const heading = document.createElement("h3");
    const link = document.createElement("a");
    link.href = item.url;
    link.rel = "noopener noreferrer";
    link.referrerPolicy = "no-referrer";
    link.textContent = item.title || item.url;
    heading.append(link);
    card.append(heading);

    const url = document.createElement("a");
    url.className = "result-url";
    url.href = item.url;
    url.rel = "noopener noreferrer";
    url.referrerPolicy = "no-referrer";
    url.textContent = item.url;
    card.append(url);

    if (item.media) {
      const details = [
        item.media.width && item.media.height ? item.media.width + " × " + item.media.height + " px" : "Dimensions unavailable",
        item.media.byte_size ? Math.round(item.media.byte_size / 1024) + " KiB" : "",
        item.media.mime_verified ? "MIME verified" : "Unverified"
      ].filter(Boolean).join(" · ");
      addText(card, "p", details + " · Original status not asserted", "media-details");

      // Remote media is never fetched automatically: loading a preview discloses
      // the visitor's IP to the image host, so require a deliberate click.
      const previewUrl = item.url;
      let safePreviewUrl = null;
      try {
        const parsedPreview = new URL(previewUrl);
        if (parsedPreview.protocol === "https:" && !parsedPreview.username && !parsedPreview.password) {
          safePreviewUrl = parsedPreview.href;
        }
      } catch (_) {
        safePreviewUrl = null;
      }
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
      if (item.source_page) {
        const source = document.createElement("a");
        source.className = "result-url";
        source.href = item.source_page;
        source.rel = "noopener noreferrer";
        source.referrerPolicy = "no-referrer";
        source.textContent = "Source page: " + item.source_page;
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
      body: JSON.stringify({query, include_external: externalToggle.checked, category: categorySelect.value})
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
