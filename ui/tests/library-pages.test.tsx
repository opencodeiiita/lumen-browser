import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MockBridge } from '../src/mockBridge';
import { PagePanel } from '../src/features/pages/PagePanel';
import { PrivacyContent } from '../src/features/pages/PrivacyContent';
import { ConfirmationDialog } from '../src/features/pages/ConfirmationDialog';
import { downloadProgress, downloadStatus } from '../src/features/pages/libraryData';
import type { BrowserState } from '../src/types';

const bridge = new MockBridge();
const state = await bridge.getState();
const renderPage = (page: BrowserState['panelPage'], changes: Partial<BrowserState> = {}) => renderToStaticMarkup(<PagePanel state={{ ...state, panelPage: page, ...changes }} bridge={bridge} />);

describe('library page regressions', () => {
  test('legacy downloads have the same status in filters and rows', () => {
    expect(downloadStatus({ id: 'old', name: 'old.pdf', progress: 0.72 })).toBe('downloading');
    expect(downloadStatus({ id: 'done', name: 'done.pdf', done: true })).toBe('complete');
    expect(downloadStatus({ id: 'cancelled', name: 'draft.zip', done: true, status: 'cancelled' })).toBe('cancelled');
    const markup = renderPage('downloads');
    expect(markup).toContain('Active<span>1</span>');
    expect(markup).toContain('Downloading · 72%');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('aria-valuenow="72"');
  });

  test('progress stays finite and within the progressbar range', () => {
    for (const [value, expected] of [[-0.5, 0], [0.725, 73], [1.5, 100], [NaN, 0], [Infinity, 0]]) {
      expect(downloadProgress({ id: 'progress', name: 'file.pdf', progress: value })).toBe(expected);
    }
  });

  test('download terminal states expose their available actions and status text', () => {
    const markup = renderPage('downloads', { downloads: [
      { id: 'complete', name: 'notes.pdf', status: 'complete' },
      { id: 'failed', name: 'retry.zip', status: 'failed', error: 'Connection interrupted' },
      { id: 'cancelled', name: 'draft.zip', status: 'cancelled' },
    ] });
    for (const text of ['Completed', 'Failed / cancelled', 'Cancelled', 'Connection interrupted', 'aria-label="Retry retry.zip"', 'aria-label="Open notes.pdf"', 'Show notes.pdf in folder', 'Dismiss draft.zip']) expect(markup).toContain(text);
    expect(markup).not.toContain('role="progressbar"');
  });

  test('empty bookmarks explain how to add data and disable empty exports', () => {
    const markup = renderPage('bookmarks', { bookmarks: [] });
    expect(markup).toContain('No bookmarks yet');
    expect(markup).toContain('Press Ctrl+D');
    expect(markup).toContain('0 of 0 bookmarks');
    expect(markup.match(/disabled=""/g)?.length).toBe(2);
    expect(markup).toContain('aria-pressed="true"');
  });

  test('history clearing is explicitly all-history and named independently of site data', () => {
    const markup = renderPage('history', { history: [{ title: 'Reference', url: 'https://docs.rs/', visited_at: 1797330000 }] });
    expect(markup).toContain('Clear all history…');
    expect(markup).toContain('Search History');
    expect(markup).toContain('role="search"');
    expect(markup).toContain('title="https://docs.rs/"');
    expect(markup).not.toContain('Clear browsing data');
  });

  test('privacy search filters real controls and explains a missing active website', () => {
    const render = (query: string, activeSite: string | null) => renderToStaticMarkup(<PrivacyContent state={{ ...state, activeSite }} bridge={bridge} query={query} range="all" onRangeChange={() => undefined} />);
    const camera = render('camera', 'docs.rs');
    expect(camera).toContain('Camera for docs.rs');
    expect(camera).not.toContain('Microphone for docs.rs');
    expect(camera).not.toContain('Review and clear');
    expect(render('camera', null)).toContain('No active website');
    expect(render('unmatched-query', null)).toContain('No matching privacy settings');
  });

  test('privacy data clearing requires review and does not silently clear on render', () => {
    const markup = renderToStaticMarkup(<PrivacyContent state={state} bridge={bridge} range="week" onRangeChange={() => undefined} />);
    expect(markup).toContain('Review and clear…');
    expect(markup).toContain('Time range');
    expect(markup).toContain('History-only deletion');
    expect(markup).not.toContain('role="dialog"');
  });

  test('destructive confirmations are labelled and place Cancel before confirmation', () => {
    const markup = renderToStaticMarkup(<ConfirmationDialog title="Clear all history?" description="Cookies are kept." confirmLabel="Clear all history" onConfirm={async () => undefined} onClose={() => undefined} />);
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup).toContain('Cookies are kept.');
    expect(markup.indexOf('>Cancel</button>')).toBeLessThan(markup.indexOf('>Clear all history</button>'));
  });
});
