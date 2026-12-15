import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { AlertCircle, ArrowUpRight, Bookmark, CheckCircle2, Clock, Download, ExternalLink, Folder, Grid2X2, List, Loader2, Trash2, Upload, X } from 'lucide-react';
import type { BrowserBridge, BrowserState } from '../../types';
import { ConfirmationDialog } from './ConfirmationDialog';
import { PrivacyContent } from './PrivacyContent';
import { bookmarkHost, downloadLabels, downloadProgress, downloadStatus } from './libraryData';
import { EmptyState } from './EmptyState';
import { InternalPageShell, pageMeta } from './InternalPageShell';
import { Button, Icon, IconButton, SegmentedControl, SettingsRow, Switch, TextField } from '../../ui';
import { SettingCard } from '../settings/SettingsComponents';

export function PagePanel({ state, bridge }: { state: BrowserState; bridge: BrowserBridge }) {
  const [dataRange, setDataRange] = useState<'hour' | 'day' | 'week' | 'month' | 'all'>('all');
  const [downloadDirectory, setDownloadDirectory] = useState(state.downloadsDirectory ?? '');
  const [downloadFilter, setDownloadFilter] = useState<'all' | 'active' | 'complete' | 'failed'>('all');
  const [bookmarkFolder, setBookmarkFolder] = useState('all');
  const [bookmarkView, setBookmarkView] = useState<'grid' | 'list'>('grid');
  const [clearOpen, setClearOpen] = useState(false);
  const [bookmarkToRemove, setBookmarkToRemove] = useState<NonNullable<BrowserState['bookmarks']>[number] | null>(null);
  const [bookmarkImportError, setBookmarkImportError] = useState('');
  useEffect(() => {
    if (bookmarkFolder !== 'all' && !(state.bookmarks ?? []).some((item) => bookmarkHost(item.url) === bookmarkFolder)) setBookmarkFolder('all');
  }, [bookmarkFolder, state.bookmarks]);
  const bookmarkFile = useRef<HTMLInputElement>(null);
  useEffect(() => setDownloadDirectory(state.downloadsDirectory ?? ''), [state.downloadsDirectory]);
  const page = state.panelPage ?? 'downloads';
  const meta = pageMeta[page];
  const openUrl = (url: string) => bridge.dispatch({ type: 'createTab', url });
  const exportBookmarks = () => {
    const blob = new Blob([JSON.stringify(state.bookmarks ?? [], null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'lumen-bookmarks.json';
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const exportBookmarksHtml = () => {
    const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const anchors = (state.bookmarks ?? []).map((item) => `<DT><A HREF="${escape(item.url)}">${escape(item.title)}</A>`).join('\n');
    const blob = new Blob([`<!DOCTYPE NETSCAPE-Bookmark-file-1><META charset="utf-8"><TITLE>Bookmarks</TITLE><H1>Bookmarks</H1><DL><p>${anchors}</DL>`], { type: 'text/html' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'lumen-bookmarks.html';
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const importBookmarks = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBookmarkImportError('');
    if (file.size > 10_000_000) { setBookmarkImportError('Choose a bookmark export smaller than 10 MB.'); return; }
    try {
      const contents = await file.text();
      let rows: { title?: unknown; url?: unknown }[];
      if (contents.trimStart().startsWith('<')) {
        const document = new DOMParser().parseFromString(contents, 'text/html');
        rows = [...document.querySelectorAll('a[href]')].map((anchor) => ({ title: anchor.textContent?.trim() || anchor.getAttribute('href'), url: anchor.getAttribute('href') }));
      } else {
        const parsed: unknown = JSON.parse(contents);
        if (!Array.isArray(parsed)) { setBookmarkImportError('Choose a bookmark JSON or HTML export.'); return; }
        rows = parsed;
      }
      const items = rows.flatMap((row) => {
        if (typeof row?.url !== 'string' || typeof row?.title !== 'string') return [];
        try {
          const url = new URL(row.url);
          if (!['http:', 'https:'].includes(url.protocol) || row.title.length > 512) return [];
          return [{ title: row.title, url: url.href, added_at: Date.now() }];
        } catch { return []; }
      });
      if (!items.length) { setBookmarkImportError('No readable web bookmarks were found. Existing bookmarks are kept.'); return; }
      await bridge.dispatch({ type: 'importBookmarks', items });
    } catch { setBookmarkImportError('The bookmark file could not be read. Choose a valid JSON or HTML export. Existing bookmarks are kept.'); }
  };

  const renderDownloads = (query: string) => {
    const needle = query.trim().toLowerCase();
    const downloads = state.downloads.filter((item) => {
      if (needle && !item.name.toLowerCase().includes(needle)) return false;
      if (downloadFilter === 'active') return downloadStatus(item) === 'downloading';
      if (downloadFilter === 'complete') return downloadStatus(item) === 'complete';
      if (downloadFilter === 'failed') return downloadStatus(item) === 'failed' || downloadStatus(item) === 'cancelled';
      return true;
    });
    return (
      <div className="downloads-page">
        <div className="filter-bar">
          <div className="filter-choices" role="group" aria-label="Filter downloads">{([
            { value: 'all', label: 'All', count: state.downloads.length },
            { value: 'active', label: 'Active', count: state.downloads.filter((item) => downloadStatus(item) === 'downloading').length },
            { value: 'complete', label: 'Completed', count: state.downloads.filter((item) => downloadStatus(item) === 'complete').length },
            { value: 'failed', label: 'Failed / cancelled', count: state.downloads.filter((item) => downloadStatus(item) === 'failed' || downloadStatus(item) === 'cancelled').length },
          ] as const).map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`filter-chip${downloadFilter === filter.value ? ' active' : ''}`}
              aria-pressed={downloadFilter === filter.value}
              onClick={() => setDownloadFilter(filter.value)}
            >
              {filter.label}<span>{filter.count}</span>
            </button>
          ))}</div>
          <div className="filter-bar__spacer" />
          <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'chooseDownloadFolder' })}>Choose folder</Button>
          <Button variant="ghost" onClick={() => bridge.dispatch({ type: 'openDownloadsFolder' })}><Icon as={Folder} size="sm" /> Open folder</Button>
        </div>
        <p className="library-result-summary" role="status">{downloads.length} of {state.downloads.length} downloads{needle ? ` matching “${query.trim()}”` : ''}</p>
        {downloads.length ? (
          <div className="download-cards">
            {downloads.map((item) => {
              const progress = downloadProgress(item);
              const status = downloadStatus(item);
              return (
                <article key={item.id} className={`download-card${status === 'complete' ? ' complete' : ''}`}>
                  <span className={`download-card__icon download-card__icon--${status}`}>
                    <Icon as={status === 'downloading' ? Loader2 : status === 'complete' ? CheckCircle2 : AlertCircle} size="md" />
                  </span>
                  <div className="download-card__body">
                    <strong title={item.name}>{item.name}</strong>
                    <div className="download-meta"><span className="download-status">{downloadLabels[status]}{status === 'downloading' ? ` · ${progress}%` : ''}</span>{item.error || item.bytes ? <small>{item.error || item.bytes}</small> : null}</div>
                    {status === 'downloading' ? (
                      <div className="progress" role="progressbar" aria-label={`Downloading ${item.name}`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                        <span style={{ width: `${progress}%` }} />
                      </div>
                    ) : null}
                  </div>
                  <div className="download-card__actions">
                    {status === 'downloading' ? <Button variant="secondary" aria-label={`Cancel ${item.name}`} onClick={() => bridge.dispatch({ type: 'cancelDownload', id: item.id })}>Cancel</Button> : null}
                    {status === 'failed' ? <Button variant="secondary" aria-label={`Retry ${item.name}`} onClick={() => bridge.dispatch({ type: 'retryDownload', id: item.id })}>Retry</Button> : null}
                    {status === 'complete' ? <><Button variant="secondary" aria-label={`Open ${item.name}`} onClick={() => bridge.dispatch({ type: 'openDownloadedFile', id: item.id })}>Open</Button><IconButton label={`Show ${item.name} in folder`} onClick={() => bridge.dispatch({ type: 'showDownloadFolder', id: item.id })}><Icon as={Folder} size="sm" /></IconButton></> : null}
                    {status !== 'downloading' ? <IconButton label={`Dismiss ${item.name}`} onClick={() => bridge.dispatch({ type: 'dismissDownload', id: item.id })}><Icon as={X} size="sm" /></IconButton> : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={<Icon as={Download} size="lg" />} title={needle ? 'No matching downloads' : downloadFilter === 'all' ? 'No downloads yet' : 'No downloads in this filter'} description={needle || downloadFilter !== 'all' ? 'Try another filename or choose All to see more downloads.' : 'Downloads you start will appear here with their status and progress.'} />
        )}
        <SettingCard title="Save location">
          <SettingsRow label="Download folder" description={state.downloadsDirectory || 'System Downloads folder'}>
            <TextField aria-label="Download folder path" value={downloadDirectory} onChange={(event) => setDownloadDirectory(event.target.value)} onBlur={() => bridge.dispatch({ type: 'setPreference', key: 'downloadsDirectory', value: downloadDirectory })} placeholder="Use system default" />
          </SettingsRow>
          <SettingsRow label="Ask where to save each file" description="Choose a destination when a download starts.">
            <Switch checked={!!state.askDownloadLocation} onChange={(enabled) => bridge.dispatch({ type: 'setPreference', key: 'askDownloadLocation', value: enabled })} label="Ask where to save each file" />
          </SettingsRow>
        </SettingCard>
      </div>
    );
  };

  const renderHistory = (query: string) => {
    const needle = query.trim().toLowerCase();
    const entries = (state.history ?? []).slice().reverse().filter((item) => !needle || `${item.title} ${item.url}`.toLowerCase().includes(needle));
    const groups = new Map<string, typeof entries>();
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    for (const entry of entries) {
      const timestamp = entry.visited_at * 1000;
      const day = new Date(timestamp);
      const label = timestamp >= startOfDay
        ? 'Today'
        : timestamp >= startOfDay - 86_400_000
          ? 'Yesterday'
          : timestamp >= startOfDay - 6 * 86_400_000
            ? 'Earlier this week'
            : day.toLocaleDateString([], { month: 'long', year: 'numeric' });
      groups.set(label, [...(groups.get(label) ?? []), entry]);
    }
    return (
      <div className="history-page">
        <div className="filter-bar">
          <span className="filter-summary" role="status">{entries.length} of {(state.history ?? []).length} pages{needle ? ` matching “${query.trim()}”` : ''}</span>
          <div className="filter-bar__spacer" />
          <Button variant="secondary" disabled={!(state.history ?? []).length} onClick={() => setClearOpen(true)}><Icon as={Trash2} size="sm" /> Clear all history…</Button>
        </div>
        {entries.length ? [...groups.entries()].map(([label, items]) => (
          <section key={label} className="history-group" aria-label={label}>
            <h2>{label}</h2>
            <div className="history-list">
              {items.map((item, index) => {
                const host = (() => { try { return new URL(item.url).hostname.replace(/^www\./, ''); } catch { return item.url; } })();
                return (
                  <div key={`${item.visited_at}-${index}`} className="history-item">
                    <span className="history-item__time">{new Date(item.visited_at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                    <span className="history-item__icon">{host.slice(0, 1).toUpperCase()}</span>
                    <div className="history-item__text">
                      <strong title={item.title || item.url}>{item.title || item.url}</strong>
                      <small title={item.url}>{host}</small>
                    </div>
                    <div className="history-item__actions">
                      <IconButton label={`Open ${item.title || item.url}`} onClick={() => openUrl(item.url)}><Icon as={ArrowUpRight} size="sm" /></IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )) : <EmptyState icon={<Icon as={Clock} size="lg" />} title={needle ? 'No matching history' : 'No history yet'} description={needle ? 'Try another title or website address.' : 'Pages you visit will be grouped here by day.'} />}
        {clearOpen ? <ConfirmationDialog title="Clear all history?" description="Remove all visited-page entries from this Lumen profile. This cannot be undone." confirmLabel="Clear all history"
          onClose={() => setClearOpen(false)} onConfirm={() => bridge.dispatch({ type: 'clearHistory' })}>
          <p>Cookies, website storage, bookmarks and downloaded files are kept.</p>
        </ConfirmationDialog> : null}
      </div>
    );
  };

  const renderBookmarks = (query: string) => {
    const needle = query.trim().toLowerCase();
    const all = state.bookmarks ?? [];
    const folderFor = bookmarkHost;
    const folders = [...new Set(all.map((item) => folderFor(item.url)))].sort();
    const items = all.filter((item) => (bookmarkFolder === 'all' || folderFor(item.url) === bookmarkFolder)
      && (!needle || `${item.title} ${item.url}`.toLowerCase().includes(needle)));
    return (
      <div className="bookmarks-page">
        <div className="bookmark-layout">
          <aside className="folder-tree" aria-label="Bookmark folders">
            <button type="button" className={`folder-row${bookmarkFolder === 'all' ? ' active' : ''}`} aria-pressed={bookmarkFolder === 'all'} onClick={() => setBookmarkFolder('all')}>
              <Icon as={Bookmark} size="sm" /><span>All bookmarks</span><b>{all.length}</b>
            </button>
            {folders.map((folder) => (
              <button key={folder} type="button" className={`folder-row${bookmarkFolder === folder ? ' active' : ''}`} aria-pressed={bookmarkFolder === folder} title={folder} onClick={() => setBookmarkFolder(folder)}>
                <Icon as={Folder} size="sm" /><span>{folder}</span><b>{all.filter((item) => folderFor(item.url) === folder).length}</b>
              </button>
            ))}
            {!folders.length ? <p className="inline-empty">No folders yet.</p> : null}
          </aside>
          <div className="bookmark-main">
            <div className="bookmark-toolbar">
              <SegmentedControl
                label="Bookmark view"
                value={bookmarkView}
                options={[
                  { value: 'grid', label: 'Grid', icon: <Icon as={Grid2X2} size="xs" /> },
                  { value: 'list', label: 'List', icon: <Icon as={List} size="xs" /> },
                ]}
                onChange={setBookmarkView}
              />
              <div className="filter-bar__spacer" />
              <input ref={bookmarkFile} type="file" accept="application/json,.json,text/html,.html" hidden onChange={importBookmarks} />
              <Button variant="secondary" onClick={() => bookmarkFile.current?.click()}><Icon as={Upload} size="sm" /> Import</Button>
              <Button variant="secondary" disabled={!all.length} onClick={exportBookmarks}>Export JSON</Button>
              <Button variant="ghost" disabled={!all.length} onClick={exportBookmarksHtml}>Export HTML</Button>
            </div>
            <p className="library-result-summary" role="status">{items.length} of {all.length} bookmarks{needle ? ` matching “${query.trim()}”` : ''}</p>
            {bookmarkImportError ? <p className="library-error" role="alert">{bookmarkImportError}</p> : null}
            {items.length ? (
              bookmarkView === 'grid' ? (
                <div className="bookmark-grid">
                  {items.map((item) => (
                    <article key={item.url} className="bookmark-card">
                      <span className="bookmark-card__icon">{folderFor(item.url).slice(0, 1).toUpperCase()}</span>
                      <div className="bookmark-card__text">
                        <strong title={item.title || item.url}>{item.title || item.url}</strong>
                        <small>{folderFor(item.url)}</small>
                      </div>
                      <div className="bookmark-card__actions">
                        <IconButton label={`Open ${item.title || item.url}`} onClick={() => openUrl(item.url)}><Icon as={ArrowUpRight} size="sm" /></IconButton>
                        <IconButton label={`Remove ${item.title || item.url}`} onClick={() => setBookmarkToRemove(item)}><Icon as={X} size="sm" /></IconButton>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="bookmark-list">
                  {items.map((item) => (
                    <div key={item.url} className="bookmark-row">
                      <span className="bookmark-row__icon">{folderFor(item.url).slice(0, 1).toUpperCase()}</span>
                      <div className="bookmark-row__text"><strong title={item.title || item.url}>{item.title || item.url}</strong><small title={item.url}>{item.url}</small></div>
                      <Button variant="ghost" aria-label={`Open ${item.title || item.url}`} onClick={() => openUrl(item.url)}><Icon as={ExternalLink} size="sm" /> Open</Button>
                      <Button variant="ghost" aria-label={`Remove ${item.title || item.url}`} onClick={() => setBookmarkToRemove(item)}>Remove</Button>
                    </div>
                  ))}
                </div>
              )
            ) : <EmptyState icon={<Icon as={Bookmark} size="lg" />} title={needle || bookmarkFolder !== 'all' ? 'No matching bookmarks' : 'No bookmarks yet'} description={needle || bookmarkFolder !== 'all' ? 'Try another search or choose All bookmarks.' : 'Press Ctrl+D on a page, or import a bookmark export.'} />}
          </div>
        </div>
        {bookmarkToRemove ? <ConfirmationDialog title="Remove bookmark?" description="Remove this saved link from Lumen." confirmLabel="Remove bookmark"
          onClose={() => setBookmarkToRemove(null)} onConfirm={() => bridge.dispatch({ type: 'removeBookmark', url: bookmarkToRemove.url })}>
          <strong>{bookmarkToRemove.title || bookmarkToRemove.url}</strong><p>{bookmarkToRemove.url}</p>
        </ConfirmationDialog> : null}
      </div>
    );
  };

  const renderPrivacyPage = (query: string) => <PrivacyContent state={state} bridge={bridge} query={query} range={dataRange} onRangeChange={setDataRange} />;

  return (
    <InternalPageShell key={page} state={state} bridge={bridge} page={page} title={meta.title} description={meta.description}>
      {(query) => {
        switch (page) {
          case 'downloads': return renderDownloads(query);
          case 'history': return renderHistory(query);
          case 'bookmarks': return renderBookmarks(query);
          case 'privacy': return renderPrivacyPage(query);
          default: return renderDownloads(query);
        }
      }}
    </InternalPageShell>
  );
}
