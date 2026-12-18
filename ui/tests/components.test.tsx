import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ColorPicker } from '../src/ui/ColorPicker.tsx';
import { IconButton } from '../src/ui/IconButton.tsx';
import { ListRow } from '../src/ui/ListRow.tsx';
import { Picker } from '../src/ui/Picker.tsx';
import { SegmentedControl } from '../src/ui/SegmentedControl.tsx';
import { SettingsRow } from '../src/ui/SettingsRow.tsx';
import { Slider } from '../src/ui/Slider.tsx';
import { Stepper } from '../src/ui/Stepper.tsx';
import { Switch } from '../src/ui/Switch.tsx';
import { TextField } from '../src/ui/TextField.tsx';
import { contrastOn } from '../src/ui/color.ts';
import { ClearDataModal } from '../src/features/pages/ClearDataModal.tsx';
import { EmptyState } from '../src/features/pages/EmptyState.tsx';
import { PagePanel } from '../src/features/pages/PagePanel.tsx';
import { SettingsChrome } from '../src/features/settings/SettingsChrome.tsx';
import { MockBridge } from '../src/mockBridge.ts';

const html = (node: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(node);

describe('shared control semantics', () => {
  test('switch exposes a labelled binary state and disabled state', () => {
    const on = html(<Switch checked onChange={() => undefined} label="Hide address bar" />);
    expect(on).toContain('role="switch"');
    expect(on).toContain('aria-checked="true"');
    expect(on).toContain('aria-label="Hide address bar"');

    const off = html(<Switch checked={false} onChange={() => undefined} label="Memory saver" disabled />);
    expect(off).toContain('aria-checked="false"');
    expect(off).toContain('disabled');
  });

  test('segmented control uses radios, one tab stop and arrow-key grouping', () => {
    const markup = html(
      <SegmentedControl
        label="Theme"
        value="light"
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark', disabled: true },
        ]}
        onChange={() => undefined}
      />,
    );
    expect(markup).toContain('role="radiogroup"');
    expect(markup).toContain('aria-label="Theme"');
    expect(markup.match(/role="radio"/g)?.length).toBe(3);
    expect(markup.match(/tabindex="0"/g)?.length).toBe(1);
    expect(markup).toContain('aria-checked="true"');
    expect(markup).toContain('disabled');
  });

  test('settings rows connect their visible label to the control group', () => {
    const markup = html(
      <SettingsRow label="Density" description="Compact rows leave more room for the page.">
        <Switch checked={false} onChange={() => undefined} label="Density" />
      </SettingsRow>,
    );
    expect(markup).toContain('ui-settings-row__label');
    expect(markup).toContain('Compact rows leave more room for the page.');
    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-labelledby=');
  });

  test('text field, icon button, list row, slider and colour picker keep accessible contracts', () => {
    const field = html(<TextField aria-label="Address and search" invalid disabled placeholder="Search" />);
    expect(field).toContain('aria-invalid="true"');
    expect(field).toContain('disabled');
    expect(field).toContain('ui-invalid');

    const icon = html(<IconButton label="Back"><span /></IconButton>);
    expect(icon).toContain('aria-label="Back"');
    expect(icon).toContain('title="Back"');

    const selected = html(<ListRow title="GitHub" selected />);
    expect(selected).toContain('aria-current="true"');
    expect(selected).toContain('ui-selected');

    const slider = html(<Slider label="Sidebar width" min={180} max={360} value={240} onChange={() => undefined} format={(value) => `${value}px`} />);
    expect(slider).toContain('aria-label="Sidebar width"');
    expect(slider).toContain('240px');

    const colour = html(<ColorPicker value="#10B981" onChange={() => undefined} />);
    expect(colour).toContain('aria-label="Custom accent colour"');
    expect(colour).toContain('aria-pressed="true"');
  });

  test('picker renders selected label with listbox trigger semantics', () => {
    const markup = html(
      <Picker
        label="Search engine"
        value="google"
        options={[
          { value: 'duckduckgo', label: 'DuckDuckGo' },
          { value: 'google', label: 'Google' },
        ]}
        onChange={() => undefined}
      />,
    );
    expect(markup).toContain('aria-haspopup="listbox"');
    expect(markup).toContain('aria-label="Search engine"');
    expect(markup).toContain('Google');
  });

  test('stepper formats value and enforces min/max button states', () => {
    const atMin = html(
      <Stepper label="Sidebar width" min={180} max={360} step={20} value={180} onChange={() => undefined} format={(v) => `${v}px`} />,
    );
    expect(atMin).toContain('role="group"');
    expect(atMin).toContain('180px');
    expect(atMin).toContain('aria-label="Decrease Sidebar width" disabled=""');

    const atMax = html(
      <Stepper label="Sidebar width" min={180} max={360} step={20} value={360} onChange={() => undefined} format={(v) => `${v}px`} />,
    );
    expect(atMax).toContain('360px');
    expect(atMax).toContain('aria-label="Increase Sidebar width" disabled=""');
  });

  test('custom accent foreground stays readable', () => {
    expect(contrastOn('#F59E0B')).toBe('#0B0C0E');
    expect(contrastOn('#6366F1')).toBe('#0B0C0E');
    expect(contrastOn('#10B981')).toBe('#0B0C0E');
    expect(contrastOn('#FFFFFF')).toBe('#0B0C0E');
    expect(contrastOn('not-a-colour')).toBe('#FFFFFF');
  });

  test('ClearDataModal distinguishes history, browsing data and restore defaults', () => {
    const historyHtml = html(
      <ClearDataModal mode="history" onCancel={() => undefined} onConfirm={() => undefined} />,
    );
    expect(historyHtml).toContain('Clear browsing history');
    expect(historyHtml).toContain('Cookies, site storage, open tabs and saved bookmarks stay untouched.');

    const browsingHtml = html(
      <ClearDataModal mode="browsingData" range="day" onRangeChange={() => undefined} onCancel={() => undefined} onConfirm={() => undefined} />,
    );
    expect(browsingHtml).toContain('Clear browsing data');
    expect(browsingHtml).toContain('Time range');
    expect(browsingHtml).toContain('Cookies and active site sessions');

    const restoreHtml = html(
      <ClearDataModal mode="restoreDefaults" onCancel={() => undefined} onConfirm={() => undefined} />,
    );
    expect(restoreHtml).toContain('Restore default settings?');
    expect(restoreHtml).toContain('Your bookmarks, downloads, named sessions and browsing history are not deleted.');
  });

  test('EmptyState renders status role and optional action button', () => {
    const rendered = html(
      <EmptyState
        icon={<span>*</span>}
        title="Nothing matches"
        description="Try another filter."
        action={<button type="button">Reset filters</button>}
      />,
    );
    expect(rendered).toContain('role="status"');
    expect(rendered).toContain('Nothing matches');
    expect(rendered).toContain('Reset filters');
  });

  test('PagePanel renders refreshed downloads, privacy, history and bookmarks states', async () => {
    const bridge = new MockBridge();
    const baseState = await bridge.getState();

    const downloadsHtml = html(
      <PagePanel state={{ ...baseState, panelPage: 'downloads' }} bridge={bridge} />,
    );
    expect(downloadsHtml).toContain('Save path');
    expect(downloadsHtml).toContain('status-badge');

    const privacyEmptyHtml = html(
      <PagePanel state={{ ...baseState, panelPage: 'privacy' }} bridge={bridge} />,
    );
    expect(privacyEmptyHtml).toContain('Clear data…');
    expect(privacyEmptyHtml).toContain('No active site selected.');

    const privacySiteHtml = html(
      <PagePanel
        state={{
          ...baseState,
          panelPage: 'privacy',
          activeSite: 'docs.rs',
          sitePermissions: [{ site: 'docs.rs', permission: 'camera', allowed: true }],
        }}
        bridge={bridge}
      />,
    );
    expect(privacySiteHtml).toContain('permission-pill permission-pill--allowed');
    expect(privacySiteHtml).toContain('docs.rs');

    const historyHtml = html(
      <PagePanel
        state={{
          ...baseState,
          panelPage: 'history',
          history: [{ title: 'Rust Book', url: 'https://doc.rust-lang.org/book/', visited_at: Date.now() }],
        }}
        bridge={bridge}
      />,
    );
    expect(historyHtml).toContain('Clear history');
    expect(historyHtml).toContain('Cookies &amp; site data');
    expect(historyHtml).toContain('Rust Book');

    const emptyHistoryHtml = html(
      <PagePanel state={{ ...baseState, panelPage: 'history', history: [] }} bridge={bridge} />,
    );
    expect(emptyHistoryHtml).toContain('No history yet');
    expect(emptyHistoryHtml).toContain('disabled=""');

    const emptyBookmarksHtml = html(
      <PagePanel state={{ ...baseState, panelPage: 'bookmarks', bookmarks: [] }} bridge={bridge} />,
    );
    expect(emptyBookmarksHtml).toContain('No bookmarks here');
    expect(emptyBookmarksHtml).toContain('Press Ctrl+D on a page, or import an HTML/JSON bookmark file.');

    const bookmarksHtml = html(
      <PagePanel
        state={{
          ...baseState,
          panelPage: 'bookmarks',
          bookmarks: [{ title: 'Lumen Docs', url: 'https://docs.rs/lumen', folder: 'Docs' }],
        }}
        bridge={bridge}
      />,
    );
    expect(bookmarksHtml).toContain('1 bookmark');
    expect(bookmarksHtml).toContain('Lumen Docs');
    expect(bookmarksHtml).toContain('Export JSON');
  });

  test('SettingsChrome renders navigation, search and restore defaults controls', async () => {
    const bridge = new MockBridge();
    const baseState = await bridge.getState();
    const rendered = html(
      <SettingsChrome state={{ ...baseState, settingsOpen: true }} bridge={bridge} />,
    );
    expect(rendered).toContain('Settings');
    expect(rendered).toContain('Restore defaults…');
    expect(rendered).toContain('Search settings');
  });
});
