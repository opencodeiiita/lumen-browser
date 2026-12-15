import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Bookmark, Clock, Download, Route, Search, Settings, ShieldCheck, X } from 'lucide-react';
import type { BrowserBridge, BrowserState } from '../../types';
import { shellClasses, shellStyle } from '../browser/shellStyle';
import { Icon, IconButton, TextField } from '../../ui';
import '../../styles/library-pages.css';

const browserPages = [
  ['settings', 'Settings', 'openSettings', Settings],
  ['downloads', 'Downloads', 'openDownloads', Download],
  ['privacy', 'Privacy & Security', 'openPrivacy', ShieldCheck],
  ['history', 'History', 'openHistory', Clock],
  ['bookmarks', 'Bookmarks', 'openBookmarks', Bookmark],
] as const;

export const pageMeta: Record<NonNullable<BrowserState['panelPage']>, { title: string; description: string }> = {
  settings: { title: 'Settings', description: 'Shape how Lumen looks and behaves. Websites keep their own appearance.' },
  downloads: { title: 'Downloads', description: 'Files in flight and everything you have saved.' },
  privacy: { title: 'Privacy & Security', description: 'Protection, permissions and the data sites leave behind.' },
  history: { title: 'History', description: 'Everything you have visited, grouped by day.' },
  bookmarks: { title: 'Bookmarks', description: 'Saved pages, organised by site.' },
};


export function PageTabs({ page, bridge }: { page: NonNullable<BrowserState['panelPage']>; bridge: BrowserBridge }) {
  return (
    <nav className="internal-tabs" aria-label="Browser pages">
      {browserPages.map(([id, label, type, PageIcon]) => (
        <button
          key={id}
          type="button"
          className="internal-tab"
          aria-current={id === page ? 'page' : undefined}
          onClick={() => bridge.dispatch({ type })}
        >
          <Icon as={PageIcon} size="sm" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

export function InternalPageHeader({ page, bridge, title, description, query, onQueryChange }: {
  page: NonNullable<BrowserState['panelPage']>;
  bridge: BrowserBridge;
  title: string;
  description: string;
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const searchLabel = page === 'settings' ? 'Search settings' : `Search ${title}`;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return <header className="internal-header">
    <div className="internal-title-row">
      <div className="internal-brand">
        <span className="internal-logo"><Icon as={Route} size="sm" /></span>
        <div className="internal-heading"><h1>{title}</h1><p>{description}</p></div>
      </div>
      <div className="internal-tools">
        <div role="search" aria-label={searchLabel}>
          <TextField inputRef={searchRef} type="search" containerClassName="internal-search" leading={<Icon as={Search} size="sm" />}
            trailing={query ? <IconButton label={`Clear ${title.toLowerCase()} search`} size="sm" onClick={() => { onQueryChange(''); searchRef.current?.focus(); }}><Icon as={X} size="xs" /></IconButton> : <kbd>Ctrl K</kbd>}
            value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder={searchLabel} aria-label={searchLabel} />
        </div>
        <IconButton label={page === 'settings' ? 'Close Settings' : 'Close page'} className="internal-close" onClick={() => bridge.dispatch({ type: 'closeSettings' })}><Icon as={X} size="sm" /></IconButton>
      </div>
    </div>
    <PageTabs page={page} bridge={bridge} />
  </header>;
}

export function InternalPageShell({
  state,
  bridge,
  page,
  title,
  description,
  contentClassName = '',
  toolbar,
  children,
}: {
  state: BrowserState;
  bridge: BrowserBridge;
  page: NonNullable<BrowserState['panelPage']>;
  title: string;
  description: string;
  contentClassName?: string;
  toolbar?: ReactNode;
  children: (query: string) => ReactNode;
}) {
  const [query, setQuery] = useState('');
  return (
    <div className={shellClasses(state, `internal-page library-pages${state.minimalChrome ? ' top-flush' : ''}`)} style={shellStyle(state)}>
      <InternalPageHeader page={page} bridge={bridge} title={title} description={description} query={query} onQueryChange={setQuery} />
      {toolbar ? <div className="internal-toolbar">{toolbar}</div> : null}
      <main className={`internal-content ${contentClassName}`.trim()}>
        {children(query)}
      </main>
    </div>
  );
}
