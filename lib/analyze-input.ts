export type AnalyzeInputMode = "url" | "text";

export type AnalyzeRequestPayload = {
  inputText: string | null;
  inputUrl: string | null;
};

const MIN_TEXT_LENGTH = 20;

export function isValidArticleUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withScheme);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeArticleUrl(raw: string): string {
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function validateAnalyzeInput(
  mode: AnalyzeInputMode,
  text: string,
  url: string,
): string | null {
  const trimmedText = text.trim();
  const trimmedUrl = url.trim();

  if (mode === "url") {
    if (!trimmedUrl) {
      return "Enter an article link to analyze.";
    }
    if (!isValidArticleUrl(trimmedUrl)) {
      return "Enter a valid http or https article URL.";
    }
    return null;
  }

  if (!trimmedText) {
    return "Paste article text to analyze.";
  }
  if (trimmedText.length < MIN_TEXT_LENGTH) {
    return `Article text is too short. Add at least ${MIN_TEXT_LENGTH} characters.`;
  }
  return null;
}

/** Exactly one of inputText or inputUrl — for Gemini URL search vs pasted text. */
export function buildAnalyzeRequest(
  mode: AnalyzeInputMode,
  text: string,
  url: string,
): AnalyzeRequestPayload {
  if (mode === "url") {
    return {
      inputText: null,
      inputUrl: normalizeArticleUrl(url),
    };
  }
  return {
    inputText: text.trim(),
    inputUrl: null,
  };
}

export function hasAnalyzeInput(mode: AnalyzeInputMode, text: string, url: string): boolean {
  return validateAnalyzeInput(mode, text, url) === null;
}
