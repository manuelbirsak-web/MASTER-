function compactCode(value) {
  return String(value || "").replace(/\s+/g, "").toUpperCase();
}

function cleanModelPrefix(value) {
  return String(value || "")
    .replace(/\s*-\s*(?:\d+\s*(?:pics|images)|\d+\s*x|3600px|3600x\d+|video)\b[\s\S]*$/i, "")
    .replace(/\s*[-–—]+\s*$/g, "")
    .replace(/^\s*[-–—]+\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isTokyoDollSourceTitle(title) {
  return /^(?:Re:\s*)?TokyoDoll\b/i.test(String(title || "").trim());
}

export function parseSourceTitle(title) {
  const raw = String(title || "").replace(/^Re:\s*/i, "").replace(/\s+/g, " ").trim();
  if (!/^TokyoDoll\b/i.test(raw)) return null;

  const cleaned = raw.replace(/^TokyoDoll\s*/i, "").replace(/^[-–—]\s*/, "").trim();
  let set = null;
  let match = cleaned.match(/\bVIP\s+Set\s+([A-Za-z]?\d+\s*[A-Za-z]?)\b/i);
  let setIndex = -1;
  if (match) {
    set = "VIP " + compactCode(match[1]);
    setIndex = match.index;
  } else {
    match = cleaned.match(/\bSet\s+VIP\s+([A-Za-z]?\d+\s*[A-Za-z]?)\b/i);
    if (match) {
      set = "VIP " + compactCode(match[1]);
      setIndex = match.index;
    }
  }

  if (!match) {
    match = cleaned.match(/\bSet\s+([A-Za-z]?\d+\s*[A-Za-z]?)\b/i);
    if (match) {
      set = compactCode(match[1]);
      setIndex = match.index;
    }
  }

  if (!match) {
    match = cleaned.match(/\bVIP\s*([A-Za-z]?\d+\s*[A-Za-z]?)\b/i);
    if (match) {
      set = "VIP " + compactCode(match[1]);
      setIndex = match.index;
    }
  }

  if (!match) {
    match = cleaned.match(/\b(?:New Year Special|Christmas)\s+\d{4}[A-Z]?\b/i);
    if (match) {
      set = match[0].replace(/\s+/g, " ").trim();
      setIndex = match.index;
    }
  }

  if (!match) {
    match = cleaned.match(/\bS\d{2,}[A-Z]?\s*(?:x\d+)?\s*$/i);
    if (match) {
      set = compactCode(match[0].match(/S\d{2,}[A-Z]?/i)?.[0]);
      setIndex = match.index;
    }
  }

  if (!match) {
    match = cleaned.match(/(?:^|\s-\s)(\d{3}[A-Z]?)\s*(?=-\s*\d+\s*(?:pics|images)\b)/i);
    if (match) {
      set = compactCode(match[1]);
      setIndex = match.index + match[0].lastIndexOf(match[1]);
    }
  }

  if (!match) {
    match = cleaned.match(/(?:^|\s-\s|\s)(\d{3}[A-Z]?)\s*(?:\(x\d+\))?\s*$/i);
    if (match) {
      set = compactCode(match[1]);
      setIndex = match.index + match[0].lastIndexOf(match[1]);
    }
  }

  if (set) {
    const model = cleanModelPrefix(cleaned.slice(0, setIndex)).replace(/^\d{3,}\s+/, "");
    return model ? { model, set, sourceTitle: raw } : null;
  }

  const modelOnly = cleaned.match(/^(.+?)\s+-\s+\d+\s*(?:pics|images)\b/i);
  if (modelOnly) {
    const model = cleanModelPrefix(modelOnly[1]);
    return model ? { model, set: null, sourceTitle: raw } : null;
  }

  return null;
}
