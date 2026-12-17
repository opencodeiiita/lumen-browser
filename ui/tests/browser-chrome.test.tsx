import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MockBridge } from '../src/mockBridge';
import { SidebarChrome } from '../src/features/browser/SidebarChrome';
import { TabItem } from '../src/features/browser/TabItem';
import { ToolbarChrome } from '../src/features/browser/ToolbarChrome';
import { WindowControls } from '../src/features/browser/WindowControls';

const bridge = new MockBridge();
const state = await bridge.getState();
const tab = state.tabs.find((item) => item.active)!;
const renderTab = (changes = {}) => renderToStaticMarkup(
  <TabItem tab={{ ...tab, ...changes }} bridge={bridge} onActivate={() => undefined} onClose={() => undefined} />,
);

describe('browser chrome accessibility', () => {
  test('current and loading tabs expose states independently of colour', () => {
    const current = renderTab({ loading: true });
    expect(current).toContain('aria-current="page"');
    expect(current).toContain('aria-busy="true"');
    expect(current).toContain('chrome-tab-spinner');
    expect(renderTab({ active: false, loading: false })).not.toContain('aria-current=');
    expect(renderTab({ active: false, loading: false })).not.toContain('aria-busy=');
  });

  test('long tab names remain available to rail users and assistive technology', () => {
    const title = 'Reference documentation — a title longer than the sidebar can display';
    const markup = renderTab({ title });
    expect(markup).toContain(`aria-label="${title}"`);
    expect(markup).toContain(`title="${title}"`);
    expect(markup).toContain('class="favicon"');
  });

  test('collapsed native rail keeps named controls and every tab', () => {
    const markup = renderToStaticMarkup(<SidebarChrome state={{ ...state, sidebarCollapsed: true }} bridge={bridge} />);
    expect(markup).toContain('sidebar-collapsed');
    expect(markup).toContain('aria-label="Tabs and browser navigation"');
    expect(markup).toContain('aria-label="Expand sidebar"');
    expect(markup).toContain('aria-label="Downloads"');
    expect(markup.match(/class="tab-main"/g)?.length).toBe(state.tabs.filter((item) => item.workspaceId === state.activeWorkspaceId).length);
  });

  test('unfocused toolbar shows the committed site and real loading state', () => {
    const markup = renderToStaticMarkup(<ToolbarChrome state={{ ...state, isLoading: true }} bridge={bridge} />);
    expect(markup).toContain(`value="${tab.host}"`);
    expect(markup).toContain('aria-label="Address and search"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('aria-label="Stop"');
    expect(markup).toContain('aria-label="Forward"');
    expect(markup).toContain('disabled=""');
  });

  test('both toolbar presentations share named window controls', () => {
    const markup = renderToStaticMarkup(<WindowControls bridge={bridge} />);
    expect(markup).toContain('role="group" aria-label="Window controls"');
    for (const name of ['Close window', 'Minimize window', 'Maximize or restore window']) {
      expect(markup).toContain(`aria-label="${name}"`);
    }
    expect(markup.match(/type="button"/g)?.length).toBe(3);
  });
});
