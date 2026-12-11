const GIRLSRELEASED_ORIGIN = "https://" + ["girlsreleased", "com"].join(".");

export const SITE_FALLBACK = Object.freeze({
  sourceUrl: GIRLSRELEASED_ORIGIN + "/site/tokyodoll.tv",
  sourceLabel: "GirlsReleased TokyoDoll-archief"
});

const archiveOverride = (model, set, setId = null) => Object.freeze({
  sourceUrl: setId ? GIRLSRELEASED_ORIGIN + "/set/" + setId : SITE_FALLBACK.sourceUrl,
  sourceLabel: setId
    ? "GirlsReleased · " + model + " · Set " + set
    : `Zoek ${model} set ${set} in GirlsReleased`
});

export const SOURCE_OVERRIDES = Object.freeze({
  "asya n::001a": archiveOverride("Asya N", "001A"),
  "asya n::002": archiveOverride("Asya N", "002"),
  "emiliya s::004": archiveOverride("Emiliya S", "004"),
  "sofya g::1": archiveOverride("Sofya G", "1"),
  "sofya g::2": archiveOverride("Sofya G", "2"),
  "sophia k::2": archiveOverride("Sophia K", "2"),
  "matryona v::2": archiveOverride("Matryona V", "2"),
  "milana r::3a": archiveOverride("Milana R", "3A"),
  "liliya p::003a": archiveOverride("Liliya P", "003A"),
  "margarita e::001": archiveOverride("Margarita E", "001"),
  "maria o::3": archiveOverride("Maria O", "3"),
  "marina n::003": archiveOverride("Marina N", "003"),
  "yana k::003": archiveOverride("Yana K", "003"),
  "yana k::004": archiveOverride("Yana K", "004"),
  "yana k::1": archiveOverride("Yana K", "1"),
  "alisa l::1b": archiveOverride("Alisa L", "1B", "79835"),
  "alisa l::2": archiveOverride("Alisa L", "2", "142426"),
  "anfisa k::2": archiveOverride("Anfisa K", "2", "82515"),
  "kristina m::2a": Object.freeze({
    sourceUrl: GIRLSRELEASED_ORIGIN + "/set/80168",
    sourceLabel: "GirlsReleased set 80168"
  })
});

export function sourceOverrideFor(group) {
  const model = String(group?.model || "").trim().toLocaleLowerCase("nl-NL");
  const setName = String(group?.set || "").trim().toLocaleLowerCase("nl-NL");
  return SOURCE_OVERRIDES[`${model}::${setName}`] || null;
}
