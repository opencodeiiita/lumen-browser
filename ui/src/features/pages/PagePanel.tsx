import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Database,
  Download,
  ExternalLink,
  Folder,
  Grid2X2,
  List,
  Loader2,
  Lock,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { BrowserBridge, BrowserState } from '../../types';
import { dataRangeOptions } from '../settings/settingsData';
import { ClearDataModal, type BrowsingDataRange } from './ClearDataModal';
import { EmptyState } from './EmptyState';
import { InternalPageShell, pageMeta } from './InternalPageShell';
import { Button, Icon, IconButton, Picker, SegmentedControl, SettingsRow, Switch, TextField } from '../../ui';
import { SettingCard } from '../settings/SettingsComponents';

const DOWNLOAD_STATUS_LABELS = {
  downloading: 'In progress',
  complete: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
} as const;

export function PagePanel({ state, bridge }: { state: BrowserState; bridge: BrowserBridge }) {
  const [dataRange, setDataRange] = useState<BrowsingDataRange>('all');
  const [downloadDirectory, setDownloadDirectory] = useState(state.downloadsDirectory ?? '');
  const [folderSaved, setFolderSaved] = useState(false);
  const [downloadFilter, setDownloadFilter] = useState<'all' | 'active' | 'complete' | 'failed'>('all');
  const [bookmarkFolder, setBookmarkFolder] = useState('all');
  const [bookmarkView, setBookmarkView] = useState<'grid' | 'list'>('grid');
  const [bookmarkNotice, setBookmarkNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [confirmModal, setConfirmModal] = useState<'history' | 'browsingData' | null>(null);
  const bookmarkFile = useRef<HTMLInputElement>(null);

  useEffect(() => setDownloadDirectory(state.downloadsDirectory ?? ''), [state.downloadsDirectory]);

  const page = state.panelPage ?? 'downloads';
  const meta = pageMeta[page];
  const openUrl = (url: string) => bridge.dispatch({ type: 'createTab', url });

  const saveDownloadDirectory = () => {
    bridge.dispatch({ type: 'setPreference', key: 'downloadsDirectory', value: downloadDirectory.trim() });
    setFolderSaved(true);
    window.setTimeout(() => setFolderSaved(false), 1800);
  };

  const exportBookmarks = () => {
    const blob = new Blob([JSON.stringify(state.bookmarks ?? [], null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'lumen-bookmarks.json';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportBookmarksHtml = () => {
    const escape = (value: string) =>
      value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const anchors = (state.bookmarks ?? [])
      .map((item) => `<DT><A HREF="${escape(item.url)}">${escape(item.title)}</A>`)
      .join('\n');
    const blob = new Blob(
      [`<!DOCTYPE NETSCAPE-Bookmark-file-1><META charset="utf-8"><TITLE>Bookmarks</TITLE><H1>Bookmarks</H1><DL><p>${anchors}</DL>`],
      { type: 'text/html' },
    );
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
    if (file.size > 10_000_000) {
      setBookmarkNotice({ tone: 'error', text: 'File exceeds 10 MB limit; existing bookmarks were kept.' });
      return;
    }
    try {
      const contents = await file.text();
      let rows: { title?: unknown; url?: unknown }[];
      if (contents.trimStart().startsWith('<')) {
        const doc = new DOMParser().parseFromString(contents, 'text/html');
        rows = [...doc.querySelectorAll('a[href]')].map((anchor) => ({
          title: anchor.textContent?.trim() || anchor.getAttribute('href'),
          url: anchor.getAttribute('href'),
        }));
      } else {
        const parsed: unknown = JSON.parse(contents);
        if (!Array.isArray(parsed)) {
          setBookmarkNotice({ tone: 'error', text: 'Invalid bookmark JSON; expected an array of entries.' });
          return;
        }
        rows = parsed;
      }
      const items = rows.flatMap((row) => {
        if (typeof row?.url !== 'string' || typeof row?.title !== 'string') return [];
        try {
          const url = new URL(row.url);
          if (!['http:', 'https:'].includes(url.protocol) || row.title.length > 512) return [];
          return [{ title: row.title, url: url.href, added_at: Date.now() }];
        } catch {
          return [];
        }
      });
      if (!items.length) {
        setBookmarkNotice({ tone: 'error', text: 'No valid HTTP/HTTPS bookmarks found in file.' });
        return;
      }
      bridge.dispatch({ type: 'importBookmarks', items });
      setBookmarkNotice({ tone: 'ok', text: `Imported ${items.length} bookmark${items.length === 1 ? '' : 's'}.` });
    } catch {
      setBookmarkNotice({ tone: 'error', text: 'Could not read bookmark file; existing bookmarks were kept.' });
    }
  };

  const renderDownloads = (query: string, clearQuery: () => void) => {
    const needle = query.trim().toLowerCase();
    const downloads = state.downloads.filter((item) => {
      if (needle && !item.name.toLowerCase().includes(needle)) return false;
      if (downloadFilter === 'active') return item.status === 'downloading';
      if (downloadFilter === 'complete') return item.status === 'complete';
      if (downloadFilter === 'failed') return item.status === 'failed' || item.status === 'cancelled';
      return true;
    });
    const isFiltered = Boolean(needle) || downloadFilter !== 'all';

    return (
      <div className="downloads-page">
        <div className="filter-bar">
          {([
            { value: 'all', label: 'All', count: state.downloads.length },
            { value: 'active', label: 'Active', count: state.downloads.filter((item) => item.status === 'downloading').length },
            { value: 'complete', label: 'Completed', count: state.downloads.filter((item) => item.status === 'complete').length },
            { value: 'failed', label: 'Failed', count: state.downloads.filter((item) => item.status === 'failed' || item.status === 'cancelled').length },
          ] as const).map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={downloadFilter === filter.value}
              className={`filter-chip${downloadFilter === filter.value ? ' active' : ''}`}
              onClick={() => setDownloadFilter(filter.value)}
            >
              {filter.label}
              <span>{filter.count}</span>
            </button>
          ))}
          <div className="filter-bar__spacer" />
          <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'chooseDownloadFolder' })}>Choose folder</Button>
          <Button variant="ghost" onClick={() => bridge.dispatch({ type: 'openDownloadsFolder' })}>
            <Icon as={Folder} size="sm" /> Open folder
          </Button>
        </div>

        <p className="page-status-line" role="status" aria-live="polite">
          Showing {downloads.length} of {state.downloads.length} download{state.downloads.length === 1 ? '' : 's'}
          {needle ? ` matching “${query.trim()}”` : ''}
        </p>

        {downloads.length ? (
          <div className="download-cards">
            {downloads.map((item) => {
              const progress = Math.round((item.progress ?? 0) * 100);
              const status = item.status ?? 'downloading';
              return (
                <article key={item.id} className={`download-card${status === 'complete' ? ' complete' : ''}`}>
                  <span className={`download-card__icon download-card__icon--${status}`}>
                    <Icon as={status === 'downloading' ? Loader2 : status === 'complete' ? CheckCircle2 : AlertCircle} size="md" />
                  </span>
                  <div className="download-card__body">
                    <div className="download-card__title-row">
                      <strong title={item.name}>{item.name}</strong>
                      <span className={`status-badge status-badge--${status}`}>
                        {status === 'downloading' ? `${DOWNLOAD_STATUS_LABELS[status]} · ${progress}%` : DOWNLOAD_STATUS_LABELS[status]}
                      </span>
                    </div>
                    <small className={item.error ? 'download-card__error' : undefined}>{item.error || item.bytes || DOWNLOAD_STATUS_LABELS[status]}</small>
                    {status === 'downloading' ? (
                      <div className="progress" role="progressbar" aria-label={`Downloading ${item.name}`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                        <span style={{ width: `${progress}%` }} />
                      </div>
                    ) : null}
                  </div>
                  <div className="download-card__actions">
                    {status === 'downloading' ? (
                      <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'cancelDownload', id: item.id })}>Cancel</Button>
                    ) : null}
                    {status === 'failed' ? (
                      <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'retryDownload', id: item.id })}>Retry</Button>
                    ) : null}
                    {status === 'complete' ? (
                      <>
                        <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'openDownloadedFile', id: item.id })}>Open</Button>
                        <IconButton label={`Show ${item.name} in folder`} onClick={() => bridge.dispatch({ type: 'showDownloadFolder', id: item.id })}>
                          <Icon as={Folder} size="sm" />
                        </IconButton>
                      </>
                    ) : null}
                    {status !== 'downloading' ? (
                      <IconButton label={`Dismiss ${item.name}`} onClick={() => bridge.dispatch({ type: 'dismissDownload', id: item.id })}>
                        <Icon as={X} size="sm" />
                      </IconButton>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Icon as={Download} size="lg" />}
            title={isFiltered ? 'No matching downloads' : 'No downloads yet'}
            description={
              isFiltered
                ? 'Try clearing your search or switching back to All downloads.'
                : 'Files you download will appear here with their progress and available actions.'
            }
            action={
              isFiltered ? (
                <Button variant="secondary" onClick={() => { clearQuery(); setDownloadFilter('all'); }}>
                  Show all downloads
                </Button>
              ) : undefined
            }
          />
        )}

        <SettingCard title="Save location">
          <SettingsRow label="Download folder" description={state.downloadsDirectory || 'System Downloads folder'}>
            <div className="download-folder-controls">
              <TextField
                aria-label="Download folder path"
                value={downloadDirectory}
                onChange={(event) => setDownloadDirectory(event.target.value)}
                onBlur={saveDownloadDirectory}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    saveDownloadDirectory();
                  }
                }}
                placeholder="Use system default"
              />
              <Button variant="secondary" onClick={saveDownloadDirectory}>
                {folderSaved ? <><Icon as={Check} size="xs" /> Saved</> : 'Save path'}
              </Button>
            </div>
          </SettingsRow>
          <SettingsRow label="Ask where to save each file" description="Choose a destination before a download begins.">
            <Switch
              checked={!!state.askDownloadLocation}
              onChange={(enabled) => bridge.dispatch({ type: 'setPreference', key: 'askDownloadLocation', value: enabled })}
              label="Ask where to save each file"
            />
          </SettingsRow>
        </SettingCard>
      </div>
    );
  };

  const renderHistory = (query: string, clearQuery: () => void) => {
    const allHistory = state.history ?? [];
    const needle = query.trim().toLowerCase();
    const entries = allHistory
      .slice()
      .reverse()
      .filter((item) => !needle || `${item.title} ${item.url}`.toLowerCase().includes(needle));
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
          <span className="filter-summary" role="status" aria-live="polite">
            {needle ? `${entries.length} of ${allHistory.length} matching` : `${entries.length} ${entries.length === 1 ? 'page' : 'pages'}`}
          </span>
          <div className="filter-bar__spacer" />
          <Button variant="ghost" onClick={() => bridge.dispatch({ type: 'openPrivacy' })}>
            <Icon as={ShieldCheck} size="sm" /> Cookies & site data
          </Button>
          <Button variant="secondary" disabled={!allHistory.length} onClick={() => setConfirmModal('history')}>
            <Icon as={Trash2} size="sm" /> Clear history
          </Button>
        </div>

        {entries.length ? (
          [...groups.entries()].map(([label, items]) => (
            <section key={label} className="history-group">
              <h2>{label}</h2>
              <div className="history-list">
                {items.map((item, index) => {
                  const host = (() => {
                    try {
                      return new URL(item.url).hostname.replace(/^www\./, '');
                    } catch {
                      return item.url;
                    }
                  })();
                  return (
                    <div key={`${item.visited_at}-${index}`} className="history-item">
                      <span className="history-item__time">
                        {new Date(item.visited_at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                      </span>
                      <span className="history-item__icon">{host.slice(0, 1).toUpperCase()}</span>
                      <div className="history-item__text">
                        <strong title={item.title || item.url}>{item.title || item.url}</strong>
                        <small title={item.url}>{host}</small>
                      </div>
                      <div className="history-item__actions">
                        <IconButton label={`Open ${item.title || item.url}`} onClick={() => openUrl(item.url)}>
                          <Icon as={ArrowUpRight} size="sm" />
                        </IconButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        ) : (
          <EmptyState
            icon={<Icon as={Clock} size="lg" />}
            title={needle ? 'No history matches your search' : 'No history yet'}
            description={
              needle
                ? `Nothing in your visited history matched “${query.trim()}”.`
                : 'Pages you visit will appear here grouped by day.'
            }
            action={needle ? <Button variant="secondary" onClick={clearQuery}>Clear search</Button> : undefined}
          />
        )}
      </div>
    );
  };

  const renderBookmarks = (query: string, clearQuery: () => void) => {
    const needle = query.trim().toLowerCase();
    const all = state.bookmarks ?? [];
    const folderFor = (url: string) => {
      try {
        return new URL(url).hostname.replace(/^www\./, '');
      } catch {
        return 'Other';
      }
    };
    const folders = [...new Set(all.map((item) => folderFor(item.url)))].sort();
    const items = all.filter(
      (item) =>
        (bookmarkFolder === 'all' || folderFor(item.url) === bookmarkFolder) &&
        (!needle || `${item.title} ${item.url}`.toLowerCase().includes(needle)),
    );
    const isFiltered = Boolean(needle) || bookmarkFolder !== 'all';

    return (
      <div className="bookmarks-page">
        <div className="bookmark-layout">
          <aside className="folder-tree" aria-label="Bookmark folders">
            <button type="button" className={`folder-row${bookmarkFolder === 'all' ? ' active' : ''}`} onClick={() => setBookmarkFolder('all')}>
              <Icon as={Bookmark} size="sm" />
              <span>All bookmarks</span>
              <b>{all.length}</b>
            </button>
            {folders.map((folder) => (
              <button
                key={folder}
                type="button"
                className={`folder-row${bookmarkFolder === folder ? ' active' : ''}`}
                onClick={() => setBookmarkFolder(folder)}
              >
                <Icon as={Folder} size="sm" />
                <span>{folder}</span>
                <b>{all.filter((item) => folderFor(item.url) === folder).length}</b>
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
              <span className="filter-summary" role="status" aria-live="polite">
                {items.length} bookmark{items.length === 1 ? '' : 's'}
              </span>
              <div className="filter-bar__spacer" />
              <input ref={bookmarkFile} type="file" accept="application/json,.json,text/html,.html" hidden onChange={importBookmarks} />
              <Button variant="secondary" onClick={() => bookmarkFile.current?.click()}>
                <Icon as={Upload} size="sm" /> Import
              </Button>
              <Button variant="secondary" disabled={!all.length} onClick={exportBookmarks}>Export JSON</Button>
              <Button variant="ghost" disabled={!all.length} onClick={exportBookmarksHtml}>Export HTML</Button>
            </div>

            {bookmarkNotice ? (
              <div className={`inline-banner inline-banner--${bookmarkNotice.tone}`} role="status" aria-live="polite">
                <span>{bookmarkNotice.text}</span>
                <IconButton label="Dismiss message" size="sm" onClick={() => setBookmarkNotice(null)}>
                  <Icon as={X} size="xs" />
                </IconButton>
              </div>
            ) : null}

            {items.length ? (
              bookmarkView === 'grid' ? (
                <div className="bookmark-grid">
                  {items.map((item) => (
                    <article key={item.url} className="bookmark-card">
                      <span className="bookmark-card__icon">{folderFor(item.url).slice(0, 1).toUpperCase()}</span>
                      <div className="bookmark-card__text">
                        <strong title={item.title || item.url}>{item.title || item.url}</strong>
                        <small title={item.url}>{folderFor(item.url)}</small>
                      </div>
                      <div className="bookmark-card__actions">
                        <IconButton label={`Open ${item.title || item.url}`} onClick={() => openUrl(item.url)}>
                          <Icon as={ArrowUpRight} size="sm" />
                        </IconButton>
                        <IconButton label={`Remove ${item.title || item.url}`} onClick={() => bridge.dispatch({ type: 'removeBookmark', url: item.url })}>
                          <Icon as={X} size="sm" />
                        </IconButton>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="bookmark-list">
                  {items.map((item) => (
                    <div key={item.url} className="bookmark-row">
                      <span className="bookmark-row__icon">{folderFor(item.url).slice(0, 1).toUpperCase()}</span>
                      <div className="bookmark-row__text">
                        <strong title={item.title || item.url}>{item.title || item.url}</strong>
                        <small title={item.url}>{item.url}</small>
                      </div>
                      <div className="bookmark-row__actions">
                        <Button variant="ghost" onClick={() => openUrl(item.url)}>
                          <Icon as={ExternalLink} size="sm" /> Open
                        </Button>
                        <Button variant="ghost" onClick={() => bridge.dispatch({ type: 'removeBookmark', url: item.url })}>Remove</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <EmptyState
                icon={<Icon as={Bookmark} size="lg" />}
                title={isFiltered ? 'No matching bookmarks' : 'No bookmarks here'}
                description={
                  isFiltered
                    ? 'Try clearing the search query or selecting All bookmarks.'
                    : 'Press Ctrl+D on a page, or import an HTML/JSON bookmark file.'
                }
                action={
                  isFiltered ? (
                    <Button variant="secondary" onClick={() => { clearQuery(); setBookmarkFolder('all'); }}>
                      View all bookmarks
                    </Button>
                  ) : undefined
                }
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderPrivacyPage = (query: string) => {
    const needle = query.trim().toLowerCase();
    const permissions = (['camera', 'microphone', 'location', 'notifications'] as const).filter(
      (permission) => !needle || permission.includes(needle),
    );
    return (
      <div className="privacy-page">
        <div className="stat-grid">
          <div className="stat-card stat-card--accent">
            <span className="stat-card__icon"><Icon as={ShieldCheck} size="md" /></span>
            <div><small>Protection</small><strong>{state.protectionEnabled ? 'Active' : 'Paused'}</strong></div>
          </div>
          <div className="stat-card">
            <span className="stat-card__icon"><Icon as={Shield} size="md" /></span>
            <div><small>Trackers blocked</small><strong>{state.engine.trackerCount ?? '—'}</strong></div>
          </div>
          <div className="stat-card">
            <span className="stat-card__icon"><Icon as={Lock} size="md" /></span>
            <div><small>Sandboxed renderer</small><strong>{state.engine.sandbox ? 'On' : 'Unavailable'}</strong></div>
          </div>
          <div className="stat-card">
            <span className="stat-card__icon"><Icon as={Database} size="md" /></span>
            <div><small>Active site</small><strong title={state.activeSite ?? 'None'}>{state.activeSite ?? 'None'}</strong></div>
          </div>
        </div>

        <SettingCard title="Tracking protection" description="Built-in tracker filtering applies across tabs; add exceptions only for sites that break.">
          <SettingsRow label="Tracking protection" description="Block known tracking scripts and third-party beacons as pages load.">
            <Switch
              checked={!!state.protectionEnabled}
              onChange={(enabled) => bridge.dispatch({ type: 'setProtectionEnabled', enabled })}
              label="Tracking protection"
            />
          </SettingsRow>
          {state.activeSite ? (
            <SettingsRow label={`Pause protection for ${state.activeSite}`} description="Disable filtering for this origin only; all other sites stay protected.">
              <Switch
                checked={!!state.protectionExceptions?.includes(state.activeSite)}
                onChange={(enabled) => bridge.dispatch({ type: 'setSiteProtectionException', site: state.activeSite!, enabled })}
                label={`Disable protection for ${state.activeSite}`}
              />
            </SettingsRow>
          ) : (
            <p className="inline-empty">Visit any website in the active tab to add a site-specific protection exception.</p>
          )}
        </SettingCard>

        {permissions.length ? (
          <SettingCard
            title="Site permissions"
            description={state.activeSite ? `Hardware and notification access granted to ${state.activeSite}.` : 'Open a website to manage per-site permissions.'}
          >
            {state.activeSite ? (
              permissions.map((permission) => {
                const allowed = !!state.sitePermissions?.some(
                  (item) => item.site === state.activeSite && item.permission === permission && item.allowed,
                );
                const label = permission[0].toUpperCase() + permission.slice(1);
                return (
                  <SettingsRow key={permission} label={label} description={allowed ? `Allowed on ${state.activeSite}` : 'Blocked by default unless allowed.'}>
                    <span className={`permission-pill${allowed ? ' permission-pill--allowed' : ''}`}>
                      {allowed ? 'Allowed' : 'Blocked'}
                    </span>
                    <Switch
                      checked={allowed}
                      onChange={(enabled) => bridge.dispatch({ type: 'setSitePermission', site: state.activeSite!, permission, allowed: enabled })}
                      label={`${label} for ${state.activeSite}`}
                    />
                  </SettingsRow>
                );
              })
            ) : (
              <p className="inline-empty">No active site selected.</p>
            )}
          </SettingCard>
        ) : null}

        <SettingCard title="Cookies, site storage & browsing data" description="Inspect per-site storage or clear browsing data for a specific window. A confirmation dialog explains what will be removed before clearing.">
          <SettingsRow label="Clear browsing data" description="Removes cookies, active logins, site storage, caches and history in the selected range.">
            <Picker label="Time range" value={dataRange} options={dataRangeOptions} onChange={setDataRange} />
            <Button variant="secondary" onClick={() => setConfirmModal('browsingData')}>Clear data…</Button>
          </SettingsRow>
          <SettingsRow label="Per-site cookies & storage" description="Inspect stored site data individually without signing out everywhere.">
            <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'openSiteData' })}>Inspect site data</Button>
          </SettingsRow>
        </SettingCard>
      </div>
    );
  };

  return (
    <>
      <InternalPageShell key={page} state={state} bridge={bridge} page={page} title={meta.title} description={meta.description}>
        {(query, clearQuery) => {
          switch (page) {
            case 'downloads': return renderDownloads(query, clearQuery);
            case 'history': return renderHistory(query, clearQuery);
            case 'bookmarks': return renderBookmarks(query, clearQuery);
            case 'privacy': return renderPrivacyPage(query);
            default: return renderDownloads(query, clearQuery);
          }
        }}
      </InternalPageShell>

      {confirmModal ? (
        <ClearDataModal
          mode={confirmModal}
          range={dataRange}
          onRangeChange={setDataRange}
          onCancel={() => setConfirmModal(null)}
          onConfirm={() => {
            if (confirmModal === 'history') {
              bridge.dispatch({ type: 'clearHistory' });
            } else {
              bridge.dispatch({ type: 'clearBrowsingData', range: dataRange });
            }
            setConfirmModal(null);
          }}
        />
      ) : null}
    </>
  );
}
