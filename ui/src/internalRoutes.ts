export type InternalPageId =
  | 'home'
  | 'settings'
  | 'privacy'
  | 'downloads'
  | 'history'
  | 'bookmarks'
  | 'about'
  | 'not-found';

export const CANONICAL_LUMEN_ROUTES = {
  home: 'lumen://home',
  settings: 'lumen://settings',
  privacy: 'lumen://privacy',
  downloads: 'lumen://downloads',
  history: 'lumen://history',
  bookmarks: 'lumen://bookmarks',
  about: 'lumen://about',
} as const;

const ROUTE_TO_PAGE: Record<string, InternalPageId> = {
  [CANONICAL_LUMEN_ROUTES.home]: 'home',
  [CANONICAL_LUMEN_ROUTES.settings]: 'settings',
  [CANONICAL_LUMEN_ROUTES.privacy]: 'privacy',
  [CANONICAL_LUMEN_ROUTES.downloads]: 'downloads',
  [CANONICAL_LUMEN_ROUTES.history]: 'history',
  [CANONICAL_LUMEN_ROUTES.bookmarks]: 'bookmarks',
  [CANONICAL_LUMEN_ROUTES.about]: 'about',
};

const PAGE_TITLES: Record<InternalPageId, string> = {
  home: 'Home',
  settings: 'Settings',
  privacy: 'Privacy & Security',
  downloads: 'Downloads',
  history: 'History',
  bookmarks: 'Bookmarks',
  about: 'About Lumen',
  'not-found': 'Page not found',
};

/**
 * Normalizes any `lumen://` route to lowercase without leading/trailing slashes.
 * Returns `null` when `input` does not use the `lumen://` scheme.
 */
export function normalizeLumenRoute(input: string): string | null {
  const trimmed = input.trim();
  const separatorIndex = trimmed.indexOf('://');
  if (separatorIndex === -1) return null;
  const scheme = trimmed.slice(0, separatorIndex).toLowerCase();
  if (scheme !== 'lumen') return null;
  const path = trimmed
    .slice(separatorIndex + 3)
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();
  return path ? `lumen://${path}` : 'lumen://not-found';
}

/** Resolves a URL to a browser-owned internal page ID, or `null` for non-`lumen://` URLs. */
export function resolveInternalRoute(url: string): InternalPageId | null {
  const normalized = normalizeLumenRoute(url);
  if (!normalized) return null;
  return ROUTE_TO_PAGE[normalized] ?? 'not-found';
}

/** Returns whether `url` is one of the 7 canonical browser-owned `lumen://` routes. */
export function isKnownLumenRoute(url: string): boolean {
  const normalized = normalizeLumenRoute(url);
  return normalized !== null && normalized in ROUTE_TO_PAGE;
}

/** Returns the canonical `lumen://` route for an internal page identifier. */
export function internalRouteForPage(page: Exclude<InternalPageId, 'not-found'>): string {
  return CANONICAL_LUMEN_ROUTES[page];
}

/** Returns a human-readable page title for a `lumen://` route. */
export function internalRouteTitle(url: string): string {
  const resolved = resolveInternalRoute(url);
  return resolved ? PAGE_TITLES[resolved] : url;
}
