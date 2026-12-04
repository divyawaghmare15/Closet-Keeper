const NETWORK_ERROR_PATTERNS = [
  /load failed/i,
  /failed to fetch/i,
  /networkerror/i,
  /network request failed/i,
  /fetch failed/i,
  /the internet connection appears to be offline/i,
  /err_internet_disconnected/i,
  /err_name_not_resolved/i,
  /timeout/i,
  /aborted/i,
];

export function isNetworkError(err: unknown): boolean {
  const message =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (!message) return false;
  return NETWORK_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Turn raw browser/fetch errors (like iOS Safari's "Load failed" or Chrome's
 * "Failed to fetch") into a clear message users can act on.
 */
export function toFriendlyError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return "You're offline. Check your internet connection and try again.";
  }
  if (isNetworkError(err)) {
    return "Can't reach the server right now. Check your connection or try again in a moment.";
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  if (typeof err === 'string' && err.trim()) {
    return err;
  }
  return fallback;
}
