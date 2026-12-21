import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { looksLikeSearchQuery, normalizeMockAddress } from '../src/addressSubmission.ts';
import {
  CANONICAL_LUMEN_ROUTES,
  internalRouteTitle,
  isKnownLumenRoute,
  normalizeLumenRoute,
  resolveInternalRoute,
} from '../src/internalRoutes.ts';
import { MockBridge } from '../src/mockBridge.ts';
import { PagePanel } from '../src/features/pages/PagePanel.tsx';

describe('canonical lumen:// route normalization and isolation', () => {
  test('normalizes all 7 canonical routes case-insensitively and strips trailing slashes', () => {
    const cases: [string, string, string][] = [
      ['lumen://home', CANONICAL_LUMEN_ROUTES.home, 'home'],
      ['LUMEN://Home/', CANONICAL_LUMEN_ROUTES.home, 'home'],
      ['lumen://settings/', CANONICAL_LUMEN_ROUTES.settings, 'settings'],
      ['LUMEN://Privacy/', CANONICAL_LUMEN_ROUTES.privacy, 'privacy'],
      ['lumen://downloads', CANONICAL_LUMEN_ROUTES.downloads, 'downloads'],
      ['lumen://history/', CANONICAL_LUMEN_ROUTES.history, 'history'],
      ['lumen://bookmarks', CANONICAL_LUMEN_ROUTES.bookmarks, 'bookmarks'],
      ['lumen://about/', CANONICAL_LUMEN_ROUTES.about, 'about'],
    ];

    for (const [input, expectedUrl, expectedId] of cases) {
      expect(normalizeLumenRoute(input)).toBe(expectedUrl);
      expect(normalizeMockAddress(input)).toBe(expectedUrl);
      expect(looksLikeSearchQuery(input)).toBe(false);
      expect(isKnownLumenRoute(input)).toBe(true);
      expect(resolveInternalRoute(input)).toBe(expectedId);
    }
  });

  test('unknown lumen:// routes resolve to not-found and never fall back to search', () => {
    for (const unknown of ['lumen://unknown', 'LUMEN://Foo/Bar/', 'lumen://']) {
      const normalized = normalizeMockAddress(unknown);
      expect(normalized).not.toBeNull();
      expect(normalized?.startsWith('lumen://')).toBe(true);
      expect(normalized?.includes('duckduckgo.com')).toBe(false);
      expect(looksLikeSearchQuery(unknown)).toBe(false);
      expect(isKnownLumenRoute(unknown)).toBe(false);
      expect(resolveInternalRoute(unknown)).toBe('not-found');
      expect(internalRouteTitle(unknown)).toBe('Page not found');
    }
  });

  test('non-lumen schemes remain isolated from internal routing', () => {
    expect(normalizeLumenRoute('https://example.com')).toBeNull();
    expect(resolveInternalRoute('https://example.com')).toBeNull();
    expect(normalizeMockAddress('javascript:alert(1)')).toBeNull();
    expect(normalizeMockAddress('data:text/html,hi')).toBeNull();
  });
});

describe('MockBridge internal route navigation and history', () => {
  test('navigates canonical routes, tracks Back/Forward, and syncs panel actions', async () => {
    const bridge = new MockBridge();
    await bridge.dispatch({ type: 'navigate', url: 'lumen://privacy/' });
    let state = await bridge.getState();
    let active = state.tabs.find((tab) => tab.active)!;
    expect(active.url).toBe('lumen://privacy');
    expect(state.panelPage).toBe('privacy');
    expect(state.canBack).toBe(true);

    await bridge.dispatch({ type: 'openDownloads' });
    state = await bridge.getState();
    active = state.tabs.find((tab) => tab.active)!;
    expect(active.url).toBe('lumen://downloads');
    expect(state.panelPage).toBe('downloads');

    await bridge.dispatch({ type: 'back' });
    state = await bridge.getState();
    active = state.tabs.find((tab) => tab.active)!;
    expect(active.url).toBe('lumen://privacy');
    expect(state.canForward).toBe(true);

    await bridge.dispatch({ type: 'forward' });
    state = await bridge.getState();
    active = state.tabs.find((tab) => tab.active)!;
    expect(active.url).toBe('lumen://downloads');
  });

  test('supports Back and Forward across tab switches', async () => {
    const bridge = new MockBridge();
    await bridge.dispatch({ type: 'activateTab', id: 'github' });
    let state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.active)?.id).toBe('github');
    expect(state.canBack).toBe(true);

    await bridge.dispatch({ type: 'back' });
    state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.active)?.id).toBe('docs');
    expect(state.canForward).toBe(true);

    await bridge.dispatch({ type: 'forward' });
    state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.active)?.id).toBe('github');
  });

  test('renders About and Not Found internal pages with keyboard-accessible recovery paths', async () => {
    const bridge = new MockBridge();
    await bridge.dispatch({ type: 'navigate', url: 'lumen://about' });
    const aboutState = await bridge.getState();
    const aboutHtml = renderToStaticMarkup(<PagePanel state={aboutState} bridge={bridge} routePage="about" />);
    expect(aboutHtml).toContain('About Lumen');
    expect(aboutHtml).toContain('lumen://privacy');

    await bridge.dispatch({ type: 'navigate', url: 'lumen://does-not-exist' });
    const notFoundState = await bridge.getState();
    const notFoundHtml = renderToStaticMarkup(<PagePanel state={notFoundState} bridge={bridge} routePage="not-found" />);
    expect(notFoundHtml).toContain('Unknown internal route');
    expect(notFoundHtml).toContain('Go to Home');
    expect(notFoundHtml).toContain('Open Settings');
  });
});
