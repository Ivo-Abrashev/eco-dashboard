const DEFAULT_CACHE_TIME = 30 * 60 * 1000;

export function getCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    const ttlMs =
      typeof parsed.ttlMs === "number" ? parsed.ttlMs : DEFAULT_CACHE_TIME;

    if (Date.now() - parsed.timestamp > ttlMs) {
      localStorage.removeItem(key);
      return null;
    }

    return parsed.data;
  } catch {
    return null;
  }
}

export function setCache(key, data, ttlMs = DEFAULT_CACHE_TIME) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        data,
        ttlMs,
        timestamp: Date.now(),
      })
    );
  } catch {
    // Ignore quota and serialization issues.
  }
}
