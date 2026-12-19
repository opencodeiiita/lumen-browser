import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { AlertCircle, ArrowUpRight, Bookmark, CheckCircle2, Clock, Database, Download, ExternalLink, Folder, Grid2X2, List, Loader2, Lock, Shield, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import type { BrowserBridge, BrowserState } from '../../types';
import { dataRangeOptions } from '../settings/settingsData';
import { EmptyState } from './EmptyState';
import { InternalPageShell, pageMeta } from './InternalPageShell';
import { Button, Icon, IconButton, Modal, Picker, SegmentedControl, SettingsRow, Switch, TextField } from '../../ui';
import { SettingCard } from '../settings/SettingsComponents';

const permissionMeta: Record<'camera' | 'microphone' | 'location' | 'notifications', { label: string; description: string }> = {
  camera: { label: 'Camera', description: 'Allow this site to request video capture.' },
  microphone: { label: 'Microphone', description: 'Allow this site to request audio recording.' },
  location: { label: 'Location', description: 'Allow this site to request your geographic location.' },
  notifications: { label: 'Notifications', description: 'Allow this site to show desktop notifications.' },
};

const downloadStatusLabel: Record<string, string> = {
  downloading: 'In progress',
  complete: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

export function PagePanel({ state, bridge }: { state: BrowserState; bridge: BrowserBridge }) {
  const [dataRange, setDataRange] = useState<'hour' | 'day' | 'week' | 'month' | 'all'>('all');
  const [downloadDirectory, setDownloadDirectory] = useState(state.downloadsDirectory ?? '');
  const [downloadFilter, setDownloadFilter] = useState<'all' | 'active' | 'complete' | 'failed'>('all');
  const [bookmarkFolder, setBookmarkFolder] = useState('all');
  const [bookmarkView, setBookmarkView] = useState<'grid' | 'list'>('grid');
  const [clearOpen, setClearOpen] = useState(false);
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
    if (!file || file.size > 10_000_000) return;
    try {
      const contents = await file.text();
      let rows: { title?: unknown; url?: unknown }[];
      if (contents.trimStart().startsWith('<')) {
        const document = new DOMParser().parseFromString(contents, 'text/html');
        rows = [...document.querySelectorAll('a[href]')].map((anchor) => ({ title: anchor.textContent?.trim() || anchor.getAttribute('href'), url: anchor.getAttribute('href') }));
      } else {
        const parsed: unknown = JSON.parse(contents);
        if (!Array.isArray(parsed)) return;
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
      bridge.dispatch({ type: 'importBookmarks', items });
    } catch { /* Invalid bookmark export; keep current bookmarks intact. */ }
  };

  const renderDownloads = (query: string) => {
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
        <div className="filter-bar" role="toolbar" aria-label="Download filters and folder actions">
          {([
            { value: 'all', label: 'All', count: state.downloads.length },
            { value: 'active', label: 'Active', count: state.downloads.filter((item) => item.status === 'downloading').length },
            { value: 'complete', label: 'Completed', count: state.downloads.filter((item) => item.status === 'complete').length },
            { value: 'failed', label: 'Failed', count: state.downloads.filter((item) => item.status === 'failed' || item.status === 'cancelled').length },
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
          ))}
          <div className="filter-bar__spacer" />
          <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'chooseDownloadFolder' })}>Choose folder</Button>
          <Button variant="ghost" onClick={() => bridge.dispatch({ type: 'openDownloadsFolder' })}><Icon as={Folder} size="sm" /> Open folder</Button>
        </div>
        {downloads.length ? (
          <div className="download-cards">
            {downloads.map((item) => {
              const progress = Math.round((item.progress ?? 0) * 100);
              const status = item.status ?? 'downloading';
              const statusText = downloadStatusLabel[status] ?? status;
              return (
                <article key={item.id} className={`download-card download-card--${status}${status === 'complete' ? ' complete' : ''}`}>
                  <span className={`download-card__icon download-card__icon--${status}`} aria-hidden="true">
                    <Icon
                      as={status === 'downloading' ? Loader2 : status === 'complete' ? CheckCircle2 : AlertCircle}
                      size="md"
                      className={status === 'downloading' ? 'download-spinner' : undefined}
                    />
                  </span>
                  <div className="download-card__body">
                    <div className="download-card__title-row">
                      <strong title={item.name}>{item.name}</strong>
                      <span className={`status-pill status-pill--${status}`}>
                        {status === 'downloading' ? `${statusText} · ${progress}%` : statusText}
                      </span>
                    </div>
                    <small>{item.error || item.bytes || statusText}</small>
                    {status === 'downloading' ? (
                      <div className="download-progress-row">
                        <div className="progress" role="progressbar" aria-label={`Downloading ${item.name}`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                          <span style={{ width: `${progress}%` }} />
                        </div>
                        <span className="download-progress-pct">{progress}%</span>
                      </div>
                    ) : null}
                  </div>
                  <div className="download-card__actions">
                    {status === 'downloading' ? <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'cancelDownload', id: item.id })}>Cancel</Button> : null}
                    {status === 'failed' ? <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'retryDownload', id: item.id })}>Retry</Button> : null}
                    {status === 'complete' ? <><Button variant="secondary" onClick={() => bridge.dispatch({ type: 'openDownloadedFile', id: item.id })}>Open</Button><IconButton label="Show in folder" onClick={() => bridge.dispatch({ type: 'showDownloadFolder', id: item.id })}><Icon as={Folder} size="sm" /></IconButton></> : null}
                    {status !== 'downloading' ? <IconButton label="Dismiss download" onClick={() => bridge.dispatch({ type: 'dismissDownload', id: item.id })}><Icon as={X} size="sm" /></IconButton> : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Icon as={Download} size="lg" />}
            title={isFiltered ? 'No matching downloads' : 'Nothing here yet'}
            description={isFiltered ? 'Try switching the status filter or clearing your search query.' : 'Downloads you start will appear here with live progress.'}
          />
        )}
        <SettingCard title="Save location" description="Control where newly downloaded files are stored.">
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
    const total = (state.history ?? []).length;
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
        <div className="filter-bar" role="toolbar" aria-label="History summary and actions">
          <span className="filter-summary">
            {needle ? `${entries.length} of ${total} ${total === 1 ? 'page' : 'pages'}` : `${entries.length} ${entries.length === 1 ? 'page' : 'pages'}`}
          </span>
          <div className="filter-bar__spacer" />
          <Button variant="secondary" disabled={!total} onClick={() => setClearOpen(true)}><Icon as={Trash2} size="sm" /> Clear history</Button>
        </div>
        {entries.length ? [...groups.entries()].map(([label, items]) => (
          <section key={label} className="history-group">
            <div className="history-group__head">
              <h2>{label}</h2>
              <span className="history-group__count">{items.length}</span>
            </div>
            <div className="history-list">
              {items.map((item, index) => {
                const host = (() => { try { return new URL(item.url).hostname.replace(/^www\./, ''); } catch { return item.url; } })();
                return (
                  <div key={`${item.visited_at}-${index}`} className="history-item">
                    <span className="history-item__time">{new Date(item.visited_at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                    <span className="history-item__icon" aria-hidden="true">{host.slice(0, 1).toUpperCase()}</span>
                    <button type="button" className="history-item__link" onClick={() => openUrl(item.url)}>
                      <strong>{item.title || item.url}</strong>
                      <small>{host}</small>
                    </button>
                    <div className="history-item__actions">
                      <IconButton label={`Open ${item.title || item.url}`} onClick={() => openUrl(item.url)}><Icon as={ArrowUpRight} size="sm" /></IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )) : (
          <EmptyState
            icon={<Icon as={Clock} size="lg" />}
            title={needle ? 'No matching history' : 'No history yet'}
            description={needle ? 'No visited pages matched your search. Clear the search bar to see all history.' : 'Pages you visit will be grouped here by day.'}
          />
        )}
        {clearOpen ? (
          <Modal label="Clear browsing history" onClose={() => setClearOpen(false)} width={460}>
            <div className="ui-modal__header">
              <div>
                <span className="ui-modal__eyebrow">Privacy</span>
                <h2 className="ui-modal__title">Clear history</h2>
                <p className="ui-modal__description">Choose a time range to clear. This cannot be undone.</p>
              </div>
            </div>
            <Picker label="Time range" value={dataRange} options={dataRangeOptions} onChange={setDataRange} />
            <div className="modal-actions">
              <Button variant="ghost" onClick={() => setClearOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => { bridge.dispatch({ type: 'clearBrowsingData', range: dataRange }); setClearOpen(false); }}>Clear data</Button>
            </div>
          </Modal>
        ) : null}
      </div>
    );
  };

  const renderBookmarks = (query: string) => {
    const needle = query.trim().toLowerCase();
    const all = state.bookmarks ?? [];
    const folderFor = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'Other'; } };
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
              <button key={folder} type="button" className={`folder-row${bookmarkFolder === folder ? ' active' : ''}`} aria-pressed={bookmarkFolder === folder} onClick={() => setBookmarkFolder(folder)}>
                <Icon as={Folder} size="sm" /><span>{folder}</span><b>{all.filter((item) => folderFor(item.url) === folder).length}</b>
              </button>
            ))}
            {!folders.length ? <p className="inline-empty">No folders yet.</p> : null}
          </aside>
          <div className="bookmark-main">
            <div className="bookmark-toolbar" role="toolbar" aria-label="Bookmark view and import or export actions">
              <SegmentedControl
                label="Bookmark view"
                value={bookmarkView}
                options={[
                  { value: 'grid', label: 'Grid', icon: <Icon as={Grid2X2} size="xs" /> },
                  { value: 'list', label: 'List', icon: <Icon as={List} size="xs" /> },
                ]}
                onChange={setBookmarkView}
              />
              <span className="filter-summary">
                {items.length} {items.length === 1 ? 'bookmark' : 'bookmarks'}
                {bookmarkFolder !== 'all' ? ` in ${bookmarkFolder}` : ''}
              </span>
              <div className="filter-bar__spacer" />
              <input ref={bookmarkFile} type="file" accept="application/json,.json,text/html,.html" hidden onChange={importBookmarks} />
              <Button variant="secondary" onClick={() => bookmarkFile.current?.click()}><Icon as={Upload} size="sm" /> Import</Button>
              <Button variant="secondary" onClick={exportBookmarks}>Export JSON</Button>
              <Button variant="ghost" onClick={exportBookmarksHtml}>Export HTML</Button>
            </div>
            {items.length ? (
              bookmarkView === 'grid' ? (
                <div className="bookmark-grid">
                  {items.map((item) => (
                    <article key={item.url} className="bookmark-card">
                      <span className="bookmark-card__icon" aria-hidden="true">{folderFor(item.url).slice(0, 1).toUpperCase()}</span>
                      <button type="button" className="bookmark-card__link" onClick={() => openUrl(item.url)}>
                        <strong title={item.title || item.url}>{item.title || item.url}</strong>
                        <small>{folderFor(item.url)}</small>
                      </button>
                      <div className="bookmark-card__actions">
                        <IconButton label={`Open ${item.title || item.url}`} onClick={() => openUrl(item.url)}><Icon as={ArrowUpRight} size="sm" /></IconButton>
                        <IconButton label={`Remove ${item.title || item.url}`} onClick={() => bridge.dispatch({ type: 'removeBookmark', url: item.url })}><Icon as={X} size="sm" /></IconButton>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="bookmark-list">
                  {items.map((item) => (
                    <div key={item.url} className="bookmark-row">
                      <span className="bookmark-row__icon" aria-hidden="true">{folderFor(item.url).slice(0, 1).toUpperCase()}</span>
                      <button type="button" className="bookmark-row__link" onClick={() => openUrl(item.url)}>
                        <strong>{item.title || item.url}</strong>
                        <small>{item.url}</small>
                      </button>
                      <div className="bookmark-row__actions">
                        <Button variant="ghost" onClick={() => openUrl(item.url)}><Icon as={ExternalLink} size="sm" /> Open</Button>
                        <Button variant="ghost" onClick={() => bridge.dispatch({ type: 'removeBookmark', url: item.url })}>Remove</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <EmptyState
                icon={<Icon as={Bookmark} size="lg" />}
                title={needle ? 'No matching bookmarks' : 'No bookmarks here'}
                description={needle ? 'Try a different search term or switch back to All bookmarks.' : 'Press Ctrl+D on a page, or import a bookmark file.'}
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderPrivacyPage = (query: string) => {
    const needle = query.trim().toLowerCase();
    const permissions = (['camera', 'microphone', 'location', 'notifications'] as const).filter((permission) => {
      if (!needle) return true;
      const metaItem = permissionMeta[permission];
      return permission.includes(needle) || metaItem.description.toLowerCase().includes(needle);
    });
    const exceptions = (state.protectionExceptions ?? []).filter((site) => !needle || site.toLowerCase().includes(needle));
    return (
      <div className="privacy-page">
        <div className="stat-grid">
          <div className={`stat-card ${state.protectionEnabled ? 'stat-card--accent' : 'stat-card--muted'}`}>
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
            <div><small>Active site</small><strong>{state.activeSite ?? 'None'}</strong></div>
          </div>
        </div>
        <SettingCard title="Protection & exceptions" description="Filtering applies to eligible pages as they load.">
          <SettingsRow label="Tracking protection" description="Block known third-party trackers and analytics scripts.">
            <Switch checked={!!state.protectionEnabled} onChange={(enabled) => bridge.dispatch({ type: 'setProtectionEnabled', enabled })} label="Tracking protection" />
          </SettingsRow>
          {state.activeSite ? (
            <SettingsRow label={`Exception for ${state.activeSite}`} description="Disable filtering for this site only.">
              <Switch checked={!!state.protectionExceptions?.includes(state.activeSite)} onChange={(enabled) => bridge.dispatch({ type: 'setSiteProtectionException', site: state.activeSite!, enabled })} label="Disable protection for this site" />
            </SettingsRow>
          ) : null}
          {exceptions.length ? (
            <SettingsRow label="Saved exceptions" description="Sites where tracking protection is currently turned off." stacked>
              <div className="exception-list">
                {exceptions.map((site) => (
                  <span key={site} className="exception-chip">
                    <span>{site}</span>
                    <button
                      type="button"
                      className="exception-chip__remove"
                      aria-label={`Remove exception for ${site}`}
                      onClick={() => bridge.dispatch({ type: 'setSiteProtectionException', site, enabled: false })}
                    >
                      <Icon as={X} size="xs" />
                    </button>
                  </span>
                ))}
              </div>
            </SettingsRow>
          ) : null}
        </SettingCard>
        {permissions.length ? (
          <SettingCard title="Site permissions" description={state.activeSite ? `Manage hardware and notification access for ${state.activeSite}.` : 'Open a site to manage its permissions.'}>
            {state.activeSite ? permissions.map((permission) => {
              const allowed = !!state.sitePermissions?.some((item) => item.site === state.activeSite && item.permission === permission && item.allowed);
              const { label, description } = permissionMeta[permission];
              return (
                <SettingsRow key={permission} label={label} description={description}>
                  <span className={`status-pill ${allowed ? 'status-pill--complete' : 'status-pill--muted'}`}>
                    {allowed ? 'Allowed' : 'Blocked'}
                  </span>
                  <Switch checked={allowed} onChange={(enabled) => bridge.dispatch({ type: 'setSitePermission', site: state.activeSite!, permission, allowed: enabled })} label={`${label} for ${state.activeSite}`} />
                </SettingsRow>
              );
            }) : <p className="inline-empty">No active site.</p>}
          </SettingCard>
        ) : null}
        <SettingCard title="Browsing data" description="Remove local browsing history, cookies, site storage, and cached files.">
          <SettingsRow label="Clear browsing data" description="Select a time range to delete stored activity.">
            <div className="privacy-data-controls">
              <Picker label="Time range" value={dataRange} options={dataRangeOptions} onChange={setDataRange} />
              <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'clearBrowsingData', range: dataRange })}>Clear data</Button>
            </div>
          </SettingsRow>
          <SettingsRow label="Site data" description="Inspect and clear stored data for websites.">
            <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'openSiteData' })}>Inspect site data</Button>
          </SettingsRow>
        </SettingCard>
      </div>
    );
  };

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
