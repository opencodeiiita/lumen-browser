import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { AlertCircle, ArrowUpRight, Bookmark, CheckCircle2, Clock, Database, Download, ExternalLink, Folder, Grid2X2, Info, List, Loader2, Lock, Shield, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import type { BrowserBridge, BrowserState } from '../../types';
import { dataRangeOptions } from '../settings/settingsData';
import { EmptyState } from './EmptyState';
import { InternalPageShell, pageMeta } from './InternalPageShell';
import { Button, Icon, IconButton, Modal, Picker, SegmentedControl, SettingsRow, Switch, TextField } from '../../ui';
import { SettingCard } from '../settings/SettingsComponents';

export function PagePanel({ state, bridge }: { state: BrowserState; bridge: BrowserBridge }) {
  const [dataRange, setDataRange] = useState<'hour' | 'day' | 'week' | 'month' | 'all'>('all');
  const [downloadDirectory, setDownloadDirectory] = useState(state.downloadsDirectory ?? '');
  const [downloadFilter, setDownloadFilter] = useState<'all' | 'active' | 'complete' | 'failed'>('all');
  const [historyRange, setHistoryRange] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [bookmarkFolder, setBookmarkFolder] = useState('all');
  const [bookmarkView, setBookmarkView] = useState<'grid' | 'list'>('grid');
  const [clearOpen, setClearOpen] = useState(false);
  const [privacyClearOpen, setPrivacyClearOpen] = useState(false);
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
    const needle = query.toLowerCase();
    const statusOf = (item: (typeof state.downloads)[number]) => item.status ?? 'downloading';
    const downloads = state.downloads.filter((item) => {
      if (needle && !item.name.toLowerCase().includes(needle)) return false;
      const itemStatus = statusOf(item);
      if (downloadFilter === 'active') return itemStatus === 'downloading';
      if (downloadFilter === 'complete') return itemStatus === 'complete';
      if (downloadFilter === 'failed') return itemStatus === 'failed' || itemStatus === 'cancelled';
      return true;
    });
    return (
      <div className="downloads-page">
        <div className="filter-bar">
          {([
            { value: 'all', label: 'All', count: state.downloads.length },
            { value: 'active', label: 'Active', count: state.downloads.filter((item) => statusOf(item) === 'downloading').length },
            { value: 'complete', label: 'Completed', count: state.downloads.filter((item) => statusOf(item) === 'complete').length },
            { value: 'failed', label: 'Failed', count: state.downloads.filter((item) => statusOf(item) === 'failed' || statusOf(item) === 'cancelled').length },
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
              const status = statusOf(item);
              const statusLabel = status === 'downloading'
                ? 'Downloading'
                : status === 'complete'
                  ? 'Completed'
                  : status === 'cancelled'
                    ? 'Cancelled'
                    : 'Failed';
              const detailText = [statusLabel, item.error || item.bytes].filter(Boolean).join(' · ');
              return (
                <article key={item.id} className={`download-card${status === 'complete' ? ' complete' : ''}`}>
                  <span className={`download-card__icon download-card__icon--${status}`} aria-hidden="true">
                    <Icon as={status === 'downloading' ? Loader2 : status === 'complete' ? CheckCircle2 : AlertCircle} size="md" className={status === 'downloading' ? 'download-card__spinner' : ''} />
                  </span>
                  <div className="download-card__body">
                    <strong title={item.name}>{item.name}</strong>
                    <small>{detailText}</small>
                    {status === 'downloading' ? (
                      <div className="download-card__progress-row">
                        <div className="progress" role="progressbar" aria-label={`Downloading ${item.name}`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                          <span style={{ width: `${progress}%` }} />
                        </div>
                        <span className="download-card__percent">{progress}%</span>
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
          <EmptyState
            icon={<Icon as={Download} size="lg" />}
            title={query || downloadFilter !== 'all' ? 'No matching downloads' : 'No downloads yet'}
            description={query || downloadFilter !== 'all' ? 'Try clearing your search or choosing another status filter.' : 'Files you download will appear here with their progress and available actions.'}
          />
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
    const needle = query.toLowerCase();
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const allHistory = (state.history ?? []).slice().reverse();
    const inRange = (visitedAt: number) => {
      const timestamp = visitedAt * 1000;
      if (historyRange === 'today') return timestamp >= startOfDay;
      if (historyRange === 'week') return timestamp >= startOfDay - 6 * 86_400_000;
      if (historyRange === 'month') return timestamp >= startOfDay - 29 * 86_400_000;
      return true;
    };
    const entries = allHistory.filter((item) => inRange(item.visited_at) && (!needle || `${item.title} ${item.url}`.toLowerCase().includes(needle)));
    const groups = new Map<string, typeof entries>();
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
          {([
            { value: 'all', label: 'All time', count: allHistory.length },
            { value: 'today', label: 'Today', count: allHistory.filter((item) => item.visited_at * 1000 >= startOfDay).length },
            { value: 'week', label: 'Last 7 days', count: allHistory.filter((item) => item.visited_at * 1000 >= startOfDay - 6 * 86_400_000).length },
            { value: 'month', label: 'Last 30 days', count: allHistory.filter((item) => item.visited_at * 1000 >= startOfDay - 29 * 86_400_000).length },
          ] as const).map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`filter-chip${historyRange === filter.value ? ' active' : ''}`}
              aria-pressed={historyRange === filter.value}
              onClick={() => setHistoryRange(filter.value)}
            >
              {filter.label}<span>{filter.count}</span>
            </button>
          ))}
          <div className="filter-bar__spacer" />
          <span className="filter-summary" role="status" aria-live="polite">{entries.length} {entries.length === 1 ? 'page' : 'pages'}</span>
          <IconButton label="Site data & cookies" title="Site data & cookies" onClick={() => bridge.dispatch({ type: 'openPrivacy' })}>
            <Icon as={Info} size="sm" />
          </IconButton>
          <Button variant="secondary" disabled={!entries.length} onClick={() => setClearOpen(true)}><Icon as={Trash2} size="sm" /> Clear history</Button>
        </div>
        {entries.length ? [...groups.entries()].map(([label, items]) => (
          <section key={label} className="history-group">
            <h2>{label}</h2>
            <div className="history-list">
              {items.map((item, index) => {
                const host = (() => { try { return new URL(item.url).hostname.replace(/^www\./, ''); } catch { return item.url; } })();
                return (
                  <div key={`${item.visited_at}-${index}`} className="history-item">
                    <span className="history-item__time">{new Date(item.visited_at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                    <span className="history-item__icon">{host.slice(0, 1).toUpperCase()}</span>
                    <div className="history-item__text">
                      <strong>{item.title || item.url}</strong>
                      <small>{host}</small>
                    </div>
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
            title={query || historyRange !== 'all' ? 'No matching history' : 'No history yet'}
            description={query || historyRange !== 'all' ? 'Try another time range or clear your search.' : 'Pages you visit will be grouped here by day.'}
          />
        )}
        {clearOpen ? (
          <Modal label="Clear browsing history" onClose={() => setClearOpen(false)} width={460}>
            <div className="ui-modal__header">
              <div>
                <span className="ui-modal__eyebrow">History</span>
                <h2 className="ui-modal__title">Clear browsing history</h2>
                <p className="ui-modal__description">Removes visited page records for the selected time range. Cookies and site storage are managed separately in Privacy &amp; Security.</p>
              </div>
            </div>
            <Picker label="Time range" value={dataRange} options={dataRangeOptions} onChange={setDataRange} />
            <div className="modal-actions">
              <Button variant="ghost" onClick={() => setClearOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => { bridge.dispatch({ type: 'clearBrowsingData', range: dataRange }); setClearOpen(false); }}>Clear history</Button>
            </div>
          </Modal>
        ) : null}
      </div>
    );
  };

  const renderBookmarks = (query: string) => {
    const needle = query.toLowerCase();
    const all = state.bookmarks ?? [];
    const folderFor = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'Other'; } };
    const folders = [...new Set(all.map((item) => folderFor(item.url)))].sort();
    const items = all.filter((item) => (bookmarkFolder === 'all' || folderFor(item.url) === bookmarkFolder)
      && (!needle || `${item.title} ${item.url}`.toLowerCase().includes(needle)));
    return (
      <div className="bookmarks-page">
        <div className="bookmark-layout">
          <aside className="folder-tree" aria-label="Bookmark folders">
            <button type="button" className={`folder-row${bookmarkFolder === 'all' ? ' active' : ''}`} onClick={() => setBookmarkFolder('all')}>
              <Icon as={Bookmark} size="sm" /><span>All bookmarks</span><b>{all.length}</b>
            </button>
            {folders.map((folder) => (
              <button key={folder} type="button" className={`folder-row${bookmarkFolder === folder ? ' active' : ''}`} onClick={() => setBookmarkFolder(folder)}>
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
              <Button variant="secondary" onClick={exportBookmarks}>Export JSON</Button>
              <Button variant="ghost" onClick={exportBookmarksHtml}>Export HTML</Button>
            </div>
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
                        <IconButton label={`Remove ${item.title || item.url}`} onClick={() => bridge.dispatch({ type: 'removeBookmark', url: item.url })}><Icon as={X} size="sm" /></IconButton>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="bookmark-list">
                  {items.map((item) => (
                    <div key={item.url} className="bookmark-row">
                      <span className="bookmark-row__icon">{folderFor(item.url).slice(0, 1).toUpperCase()}</span>
                      <div className="bookmark-row__text"><strong>{item.title || item.url}</strong><small>{item.url}</small></div>
                      <Button variant="ghost" onClick={() => openUrl(item.url)}><Icon as={ExternalLink} size="sm" /> Open</Button>
                      <Button variant="ghost" onClick={() => bridge.dispatch({ type: 'removeBookmark', url: item.url })}>Remove</Button>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <EmptyState
                icon={<Icon as={Bookmark} size="lg" />}
                title={query || bookmarkFolder !== 'all' ? 'No matching bookmarks' : 'No bookmarks here'}
                description={query || bookmarkFolder !== 'all' ? 'Try another folder or clear your search.' : 'Press Ctrl+D on a page, or import a bookmark file.'}
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderPrivacyPage = (query: string) => {
    const needle = query.toLowerCase();
    const permissions = (['camera', 'microphone', 'location', 'notifications'] as const).filter((permission) => !needle || permission.includes(needle));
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
            <div><small>Active site</small><strong>{state.activeSite ?? 'None'}</strong></div>
          </div>
        </div>
        <SettingCard title="Protection" description="Filtering applies to eligible pages as they load.">
          <SettingsRow label="Tracking protection">
            <Switch checked={!!state.protectionEnabled} onChange={(enabled) => bridge.dispatch({ type: 'setProtectionEnabled', enabled })} label="Tracking protection" />
          </SettingsRow>
          {state.activeSite ? (
            <SettingsRow label={`Exception for ${state.activeSite}`} description="Disable filtering for this site only.">
              <Switch checked={!!state.protectionExceptions?.includes(state.activeSite)} onChange={(enabled) => bridge.dispatch({ type: 'setSiteProtectionException', site: state.activeSite!, enabled })} label="Disable protection for this site" />
            </SettingsRow>
          ) : null}
        </SettingCard>
        {permissions.length ? (
          <SettingCard title="Site permissions" description={state.activeSite ? `Permissions for ${state.activeSite}.` : 'Open a site to manage its permissions.'}>
            {state.activeSite ? permissions.map((permission) => {
              const allowed = !!state.sitePermissions?.some((item) => item.site === state.activeSite && item.permission === permission && item.allowed);
              const label = permission[0].toUpperCase() + permission.slice(1);
              return (
                <SettingsRow key={permission} label={label}>
                  <Switch checked={allowed} onChange={(enabled) => bridge.dispatch({ type: 'setSitePermission', site: state.activeSite!, permission, allowed: enabled })} label={`${label} for ${state.activeSite}`} />
                </SettingsRow>
              );
            }) : <p className="inline-empty">No active site.</p>}
          </SettingCard>
        ) : null}
        <SettingCard title="Browsing data">
          <SettingsRow label="Clear browsing data" description="History, cookies, site storage and cached files.">
            <Picker label="Time range" value={dataRange} options={dataRangeOptions} onChange={setDataRange} />
            <Button variant="secondary" onClick={() => setPrivacyClearOpen(true)}>Clear data</Button>
          </SettingsRow>
          <SettingsRow label="Site data" description="Inspect and clear stored data for websites.">
            <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'openSiteData' })}>Inspect site data</Button>
          </SettingsRow>
        </SettingCard>
        {privacyClearOpen ? (
          <Modal label="Confirm clearing browsing data" onClose={() => setPrivacyClearOpen(false)} width={460}>
            <div className="ui-modal__header">
              <div>
                <span className="ui-modal__eyebrow">Privacy &amp; Security</span>
                <h2 className="ui-modal__title">Clear browsing data</h2>
                <p className="ui-modal__description">
                  Removes browsing history, cookies, site storage, and cached files for the selected time range. Bookmarks and saved settings are kept. This cannot be undone.
                </p>
              </div>
            </div>
            <Picker label="Time range" value={dataRange} options={dataRangeOptions} onChange={setDataRange} />
            <div className="modal-actions">
              <Button variant="ghost" onClick={() => setPrivacyClearOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => { bridge.dispatch({ type: 'clearBrowsingData', range: dataRange }); setPrivacyClearOpen(false); }}>Clear browsing data</Button>
            </div>
          </Modal>
        ) : null}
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
