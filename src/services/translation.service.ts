export type SupportedLanguage = "mr" | "en";

const MAX_CACHE_SIZE = 500;
const TRANSLATION_TIMEOUT_MS = 4000;
const translationCache = new Map<string, string>();

export function parseSupportedLanguage(
  value: unknown,
): SupportedLanguage | undefined {
  if (value === "mr" || value === "en") {
    return value;
  }
  return undefined;
}

function isAlreadyInTargetScript(
  text: string,
  targetLang: SupportedLanguage,
): boolean {
  if (targetLang === "mr") {
    return /[\u0900-\u097F]/.test(text) && !/[A-Za-z]/.test(text);
  }
  return /^[\x00-\x7F]*$/.test(text);
}

function setCachedTranslation(cacheKey: string, translated: string): void {
  if (translationCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey !== undefined) {
      translationCache.delete(oldestKey);
    }
  }
  translationCache.set(cacheKey, translated);
}

async function fetchGoogleTranslation(
  text: string,
  targetLang: SupportedLanguage,
): Promise<string | null> {
  try {
    const url = new URL(
      "https://translate.googleapis.com/translate_a/single",
    );
    url.searchParams.set("client", "gtx");
    url.searchParams.set("sl", "auto");
    url.searchParams.set("tl", targetLang);
    url.searchParams.set("dt", "t");
    url.searchParams.set("q", text);

    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(TRANSLATION_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as unknown;
    if (!Array.isArray(payload) || !Array.isArray(payload[0])) {
      return null;
    }

    const translated = payload[0]
      .map((segment) =>
        Array.isArray(segment) && typeof segment[0] === "string"
          ? segment[0]
          : "",
      )
      .join("")
      .trim();

    return translated || null;
  } catch {
    return null;
  }
}

async function fetchMyMemoryTranslation(
  text: string,
  targetLang: SupportedLanguage,
): Promise<string | null> {
  try {
    const sourceLang = targetLang === "mr" ? "en" : "mr";
    const url = new URL("https://api.mymemory.translated.net/get");
    url.searchParams.set("q", text);
    url.searchParams.set("langpair", `${sourceLang}|${targetLang}`);

    const response = await fetch(url, {
      signal: AbortSignal.timeout(TRANSLATION_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      responseData?: { translatedText?: unknown };
    };
    const translated =
      typeof payload?.responseData?.translatedText === "string"
        ? payload.responseData.translatedText.trim()
        : "";
    return translated || null;
  } catch {
    return null;
  }
}

export async function translateText(
  text: string,
  targetLang: SupportedLanguage,
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed || isAlreadyInTargetScript(trimmed, targetLang)) {
    return text;
  }

  const cacheKey = `${targetLang}:${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const translated =
    (await fetchGoogleTranslation(trimmed, targetLang)) ??
    (await fetchMyMemoryTranslation(trimmed, targetLang));

  if (!translated) {
    return text;
  }

  setCachedTranslation(cacheKey, translated);
  return translated;
}
