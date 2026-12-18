import type { BrowserTab } from '../../types';

/**
 * Formats the committed address label displayed when the address input is unfocused
 * while preserving `tab.url` intact whenever the user focuses to edit.
 */
export function formatCommittedAddress(tab: Pick<BrowserTab, 'host' | 'url'>): string {
  const rawUrl = tab.url.trim();
  const fallbackHost = tab.host.trim();
  if (!rawUrl) return fallbackHost;

  if (/^lumen:\/\//i.test(rawUrl)) {
    return rawUrl.toLowerCase().replace(/\/+$/, '') || rawUrl;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return (parsed.host || fallbackHost || rawUrl).replace(/^www\./, '');
    }
    return fallbackHost || rawUrl;
  } catch {
    return fallbackHost || rawUrl;
  }
}

/**
 * Computes whether an auto-hiding toolbar should stay visible. It must remain
 * revealed while hovered, while the host demands reveal, or while typing/focused.
 */
export function shouldKeepToolbarRevealed(params: {
  hovered: boolean;
  editing: boolean;
  toolbarRevealed?: boolean;
}): boolean {
  return Boolean(params.hovered || params.editing || params.toolbarRevealed);
}

/** Returns whether a tab or active chrome surface should render loading affordances. */
export function isTabLoading(tab: Pick<BrowserTab, 'active' | 'loading'>, isGlobalLoading: boolean): boolean {
  return Boolean(tab.loading || (tab.active && isGlobalLoading));
}
