export const LUMEN_HOME_URL = 'lumen://home';
export const LUMEN_SETTINGS_URL = 'lumen://settings';
export const LUMEN_PRIVACY_URL = 'lumen://privacy';
export const LUMEN_DOWNLOADS_URL = 'lumen://downloads';
export const LUMEN_HISTORY_URL = 'lumen://history';
export const LUMEN_BOOKMARKS_URL = 'lumen://bookmarks';
export const LUMEN_ABOUT_URL = 'lumen://about';

export type KnownInternalPageId = 'home' | 'settings' | 'privacy' | 'downloads' | 'history' | 'bookmarks' | 'about';
export type ShellInternalPageId = Exclude<KnownInternalPageId, 'home'> | 'not-found';

export interface HomeInternalRoute {
  kind: 'known';
  page: 'home';
  canonicalUrl: string;
  title: string;
  shellRendered: false;
}

export interface ShellKnownInternalRoute {
  kind: 'known';
  page: Exclude<KnownInternalPageId, 'home'>;
  canonicalUrl: string;
  title: string;
  shellRendered: true;
}

export type KnownInternalRoute = HomeInternalRoute | ShellKnownInternalRoute;

export interface UnknownInternalRoute {
  kind: 'unknown';
  page: 'not-found';
  canonicalUrl: string;
  requestedRoute: string;
  title: 'Page not found';
  shellRendered: true;
}

export type InternalRouteMatch = KnownInternalRoute | UnknownInternalRoute;

export const CANONICAL_INTERNAL_ROUTES: readonly {
  page: KnownInternalPageId;
  url: string;
  title: string;
  description: string;
}[] = [
  { page: 'home', url: LUMEN_HOME_URL, title: 'Home', description: 'Start page with search, favourites and recent history.' },
  { page: 'settings', url: LUMEN_SETTINGS_URL, title: 'Settings', description: 'Appearance, startup, tabs, shortcuts and accessibility.' },
  { page: 'privacy', url: LUMEN_PRIVACY_URL, title: 'Privacy & Security', description: 'Tracking protection, site permissions and browsing data.' },
  { page: 'downloads', url: LUMEN_DOWNLOADS_URL, title: 'Downloads', description: 'Active transfers, completed files and save location.' },
  { page: 'history', url: LUMEN_HISTORY_URL, title: 'History', description: 'Visited pages grouped by day with quick search.' },
  { page: 'bookmarks', url: LUMEN_BOOKMARKS_URL, title: 'Bookmarks', description: 'Saved pages organised by site with import and export.' },
  { page: 'about', url: LUMEN_ABOUT_URL, title: 'About Lumen', description: 'Version, renderer sandbox and security overview.' },
] as const;

const KNOWN_ROUTE_MAP: Record<string, KnownInternalRoute> = {
  home: { kind: 'known', page: 'home', canonicalUrl: LUMEN_HOME_URL, title: 'Home', shellRendered: false },
  settings: { kind: 'known', page: 'settings', canonicalUrl: LUMEN_SETTINGS_URL, title: 'Settings', shellRendered: true },
  privacy: { kind: 'known', page: 'privacy', canonicalUrl: LUMEN_PRIVACY_URL, title: 'Privacy & Security', shellRendered: true },
  downloads: { kind: 'known', page: 'downloads', canonicalUrl: LUMEN_DOWNLOADS_URL, title: 'Downloads', shellRendered: true },
  history: { kind: 'known', page: 'history', canonicalUrl: LUMEN_HISTORY_URL, title: 'History', shellRendered: true },
  bookmarks: { kind: 'known', page: 'bookmarks', canonicalUrl: LUMEN_BOOKMARKS_URL, title: 'Bookmarks', shellRendered: true },
  about: { kind: 'known', page: 'about', canonicalUrl: LUMEN_ABOUT_URL, title: 'About Lumen', shellRendered: true },
};

function sanitizeRemainder(remainder: string): string {
  const cleaned = Array.from(remainder.trim())
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 0x20 && code !== 0x7f;
    })
    .slice(0, 256)
    .join('');
  const splitIndex = cleaned.search(/[/?#]/);
  const host = (splitIndex === -1 ? cleaned : cleaned.slice(0, splitIndex)).toLowerCase();
  const rest = (splitIndex === -1 ? '' : cleaned.slice(splitIndex)).replace(/\/+$/, '');
  return `${host}${rest}`;
}

export function parseLumenRoute(raw: string): InternalRouteMatch | null {
  const trimmed = raw.trim();
  if (!/^lumen:\/\//i.test(trimmed)) return null;
  const remainder = trimmed.slice('lumen://'.length);
  const sanitized = sanitizeRemainder(remainder);
  const splitIndex = remainder.search(/[/?#]/);
  const host = (splitIndex === -1 ? remainder : remainder.slice(0, splitIndex)).toLowerCase();
  const rest = (splitIndex === -1 ? '' : remainder.slice(splitIndex)).replace(/\/+$/, '');

  if (rest === '' && Object.prototype.hasOwnProperty.call(KNOWN_ROUTE_MAP, host)) {
    return KNOWN_ROUTE_MAP[host];
  }

  const canonicalUrl = `lumen://${sanitized}`;
  return {
    kind: 'unknown',
    page: 'not-found',
    canonicalUrl,
    requestedRoute: canonicalUrl,
    title: 'Page not found',
    shellRendered: true,
  };
}

export function isLumenRoute(url: string): boolean {
  return parseLumenRoute(url) !== null;
}

export function isShellInternalRoute(url: string): boolean {
  const parsed = parseLumenRoute(url);
  return parsed !== null && parsed.shellRendered;
}

export function pageIdToLumenUrl(page: KnownInternalPageId): string {
  return KNOWN_ROUTE_MAP[page].canonicalUrl;
}
