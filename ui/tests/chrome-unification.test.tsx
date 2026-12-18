import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MockBridge } from '../src/mockBridge.ts';
import { SidebarChrome } from '../src/features/browser/SidebarChrome.tsx';
import { TabItem } from '../src/features/browser/TabItem.tsx';
import { ToolbarChrome } from '../src/features/browser/ToolbarChrome.tsx';
import {
  formatCommittedAddress,
  isTabLoading,
  shouldKeepToolbarRevealed,
} from '../src/features/browser/chromeState.ts';

describe('chromeState helpers for unified sidebar and address bar', () => {
  test('formats committed site concisely while keeping lumen internal routes verbatim', () => {
    expect(formatCommittedAddress({ host: 'docs.rs', url: 'https://www.docs.rs/tokio/latest' })).toBe('docs.rs');
    expect(formatCommittedAddress({ host: 'localhost', url: 'http://localhost:3000/api' })).toBe('localhost:3000');
    expect(formatCommittedAddress({ host: 'settings', url: 'lumen://settings/' })).toBe('lumen://settings');
  });

  test('keeps revealed auto-hide toolbar open during hover, editing, or host reveal', () => {
    expect(shouldKeepToolbarRevealed({ hovered: false, editing: false, toolbarRevealed: false })).toBe(false);
    expect(shouldKeepToolbarRevealed({ hovered: true, editing: false, toolbarRevealed: false })).toBe(true);
    expect(shouldKeepToolbarRevealed({ hovered: false, editing: true, toolbarRevealed: false })).toBe(true);
    expect(shouldKeepToolbarRevealed({ hovered: false, editing: false, toolbarRevealed: true })).toBe(true);
  });

  test('tracks loading state for per-tab and active global loads', () => {
    expect(isTabLoading({ active: true, loading: false }, true)).toBe(true);
    expect(isTabLoading({ active: false, loading: true }, false)).toBe(true);
    expect(isTabLoading({ active: false, loading: false }, true)).toBe(false);
  });
});

describe('SidebarChrome, TabItem, and ToolbarChrome markup contracts', () => {
  test('marks the active tab with aria-current="page" and renders distinct loading states', async () => {
    const bridge = new MockBridge();
    const state = await bridge.getState();
    const activeTab = state.tabs.find((tab) => tab.active)!;
    const inactiveTab = state.tabs.find((tab) => !tab.active)!;

    const activeHtml = renderToStaticMarkup(
      <TabItem tab={activeTab} bridge={bridge} isGlobalLoading onActivate={() => undefined} onClose={() => undefined} />,
    );
    expect(activeHtml).toContain('aria-current="page"');
    expect(activeHtml).toContain('is-loading');

    const inactiveHtml = renderToStaticMarkup(
      <TabItem tab={inactiveTab} bridge={bridge} isGlobalLoading={false} onActivate={() => undefined} onClose={() => undefined} />,
    );
    expect(inactiveHtml).not.toContain('aria-current="page"');

    const toolbarHtml = renderToStaticMarkup(
      <ToolbarChrome state={{ ...state, canBack: true, canForward: false, isLoading: true }} bridge={bridge} />,
    );
    expect(toolbarHtml).toContain('aria-label="Address and search"');
    expect(toolbarHtml).toContain('value="docs.rs"');
    expect(toolbarHtml).toContain('title="No next page"');
    expect(toolbarHtml).toContain('aria-label="Stop"');

    const rightCollapsedHtml = renderToStaticMarkup(
      <SidebarChrome state={{ ...state, sidebarCollapsed: true, sidebarSide: 'right' }} bridge={bridge} />,
    );
    expect(rightCollapsedHtml).toContain('sidebar-collapsed');
    expect(rightCollapsedHtml).toContain('sidebar-right');
  });
});
