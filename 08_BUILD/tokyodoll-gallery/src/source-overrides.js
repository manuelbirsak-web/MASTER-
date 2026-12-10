export const SITE_FALLBACK = Object.freeze({
  sourceUrl: "https://<scrubbed-url-domain>/site/tokyodoll.tv",
  sourceLabel: "GirlsReleased TokyoDoll-archief"
});

export const SOURCE_OVERRIDES = Object.freeze({
  "kristina m::2a": Object.freeze({
    sourceUrl: "https://<scrubbed-url-domain>/set/80168",
    sourceLabel: "GirlsReleased set 80168"
  })
});

export function sourceOverrideFor(group) {
  const model = String(group?.model || "").trim().toLocaleLowerCase("nl-NL");
  const setName = String(group?.set || "").trim().toLocaleLowerCase("nl-NL");
  return SOURCE_OVERRIDES[`${model}::${setName}`] || null;
}
