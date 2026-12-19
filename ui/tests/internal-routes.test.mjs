import { describe, expect, test } from 'bun:test';
import {
  CANONICAL_INTERNAL_ROUTES,
  LUMEN_ABOUT_URL,
  LUMEN_BOOKMARKS_URL,
  LUMEN_DOWNLOADS_URL,
  LUMEN_HISTORY_URL,
  LUMEN_HOME_URL,
  LUMEN_PRIVACY_URL,
  LUMEN_SETTINGS_URL,
  isLumenRoute,
  isShellInternalRoute,
  parseLumenRoute,
} from '../src/internalRoutes.ts';
import { MockBridge } from '../src/mockBridge.ts';

describe('canonical lumen:// routes', () => {
  test('parses all seven canonical routes and normalizes case and trailing slashes', () => {
    expect(CANONICAL_INTERNAL_ROUTES.map((route) => route.url)).toEqual([
      LUMEN_HOME_URL,
      LUMEN_SETTINGS_URL,
      LUMEN_PRIVACY_URL,
      LUMEN_DOWNLOADS_URL,
      LUMEN_HISTORY_URL,
      LUMEN_BOOKMARKS_URL,
      LUMEN_ABOUT_URL,
    ]);

    expect(parseLumenRoute('LUMEN://HOME/')).toMatchObject({ kind: 'known', page: 'home', canonicalUrl: LUMEN_HOME_URL });
    expect(parseLumenRoute('lumen://Settings///')).toMatchObject({ kind: 'known', page: 'settings', canonicalUrl: LUMEN_SETTINGS_URL });
    expect(parseLumenRoute('lumen://privacy')).toMatchObject({ kind: 'known', page: 'privacy', canonicalUrl: LUMEN_PRIVACY_URL });
    expect(parseLumenRoute('lumen://downloads/')).toMatchObject({ kind: 'known', page: 'downloads', canonicalUrl: LUMEN_DOWNLOADS_URL });
    expect(parseLumenRoute('lumen://history')).toMatchObject({ kind: 'known', page: 'history', canonicalUrl: LUMEN_HISTORY_URL });
    expect(parseLumenRoute('lumen://bookmarks')).toMatchObject({ kind: 'known', page: 'bookmarks', canonicalUrl: LUMEN_BOOKMARKS_URL });
    expect(parseLumenRoute('lumen://about')).toMatchObject({ kind: 'known', page: 'about', canonicalUrl: LUMEN_ABOUT_URL });
  });

  test('routes unknown lumen:// paths to internal 404 without falling through to search', () => {
    const unknown = parseLumenRoute('lumen://Extensions/Beta');
    expect(unknown).toMatchObject({
      kind: 'unknown',
      page: 'not-found',
      canonicalUrl: 'lumen://extensions/Beta',
      title: 'Page not found',
    });
    expect(isLumenRoute('lumen://extensions/Beta')).toBe(true);
    expect(isShellInternalRoute('lumen://extensions/Beta')).toBe(true);
    expect(isShellInternalRoute('lumen://home')).toBe(false);
    expect(parseLumenRoute('https://example.com')).toBeNull();
  });
});

describe('MockBridge per-tab lumen:// navigation and history', () => {
  test('supports direct navigation, Back, Forward, Reload, and tab switching', async () => {
    const bridge = new MockBridge();
    const initial = await bridge.getState();
    const firstTab = initial.tabs.find((tab) => tab.active);
    expect(firstTab).toBeDefined();

    await bridge.dispatch({ type: 'navigate', url: 'lumen://settings' });
    let state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.id === firstTab.id)?.url).toBe('lumen://settings');
    expect(state.panelPage).toBe('settings');
    expect(state.canBack).toBe(true);
    expect(state.canForward).toBe(false);

    await bridge.dispatch({ type: 'navigate', url: 'lumen://bookmarks' });
    state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.id === firstTab.id)?.url).toBe('lumen://bookmarks');
    expect(state.panelPage).toBe('bookmarks');

    await bridge.dispatch({ type: 'navigate', url: 'lumen://missing-route' });
    state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.id === firstTab.id)?.url).toBe('lumen://missing-route');
    expect(state.panelPage).toBe('not-found');

    await bridge.dispatch({ type: 'back', id: firstTab.id });
    state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.id === firstTab.id)?.url).toBe('lumen://bookmarks');
    expect(state.panelPage).toBe('bookmarks');
    expect(state.canForward).toBe(true);

    await bridge.dispatch({ type: 'forward', id: firstTab.id });
    state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.id === firstTab.id)?.url).toBe('lumen://missing-route');
    expect(state.panelPage).toBe('not-found');

    await bridge.dispatch({ type: 'reload', id: firstTab.id });
    state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.id === firstTab.id)?.url).toBe('lumen://missing-route');
    expect(state.panelPage).toBe('not-found');

    await bridge.dispatch({ type: 'createTab', url: 'lumen://about' });
    state = await bridge.getState();
    const aboutTab = state.tabs.find((tab) => tab.active);
    expect(aboutTab).toBeDefined();
    expect(aboutTab.id).not.toBe(firstTab.id);
    expect(aboutTab.url).toBe('lumen://about');
    expect(state.panelPage).toBe('about');
    expect(state.canBack).toBe(false);

    await bridge.dispatch({ type: 'activateTab', id: firstTab.id });
    state = await bridge.getState();
    expect(state.tabs.find((tab) => tab.active)?.id).toBe(firstTab.id);
    expect(state.panelPage).toBe('not-found');
    expect(state.canBack).toBe(true);
  });
});
