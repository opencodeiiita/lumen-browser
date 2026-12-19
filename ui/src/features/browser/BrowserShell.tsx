import { useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Clock, Command, Download, Ellipsis, Globe, Lock, PanelLeftClose, PanelLeftOpen, Plus, RotateCw, Route, Search, Settings, ShieldCheck, X } from 'lucide-react';
import type { BrowserBridge, BrowserState } from '../../types';
import { addressSubmission, looksLikeSearchQuery } from '../../addressSubmission';
import { CANONICAL_INTERNAL_ROUTES, isLumenRoute, parseLumenRoute } from '../../internalRoutes';
import { formatCommittedAddress, isTabLoading } from './chromeState';
import { SearchEngineIcon } from './SearchEngineIcon';
import { TabItem } from './TabItem';
import { CommandPalette, DownloadsPill } from './BrowserOverlays';
import { shellClasses, shellStyle } from './shellStyle';
import { SidebarChrome } from './SidebarChrome';
import { ToolbarChrome } from './ToolbarChrome';
import { SettingsChrome } from '../settings/SettingsChrome';
import { PagePanel } from '../pages/PagePanel';
import { Button, Icon, IconButton, ListRow, MenuItem, MenuLabel, Popover, TextField } from '../../ui';

function matchesShortcut(event: KeyboardEvent, shortcut: string | undefined, fallback: string) {
  const modifiers = [
    event.ctrlKey || event.metaKey ? 'Ctrl' : '',
    event.altKey ? 'Alt' : '',
    event.shiftKey ? 'Shift' : '',
  ].filter(Boolean);
  const pressed = event.key.length === 1 ? event.key.toUpperCase() : event.key;
  return [...modifiers, pressed].join('+').toLowerCase() === (shortcut || fallback).toLowerCase();
}


export function BrowserShell({ bridge }: { bridge: BrowserBridge }) {
  const [state, setState] = useState<BrowserState | null>(null);
  const [omnibox, setOmnibox] = useState('');
  const [focused, setFocused] = useState(false);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { bridge.getState().then(setState); return bridge.subscribe(setState); }, [bridge]);
  useEffect(() => {
    const shellWindow = window as Window & { __lumenOpenPalette?: () => void };
    shellWindow.__lumenOpenPalette = () => setPalette(true);
    return () => { delete shellWindow.__lumenOpenPalette; };
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPalette(false);
        setFocused(false);
        inputRef.current?.blur();
        return;
      }
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const shortcuts = state?.keyboardShortcuts;
      const matches = (key: keyof NonNullable<BrowserState['keyboardShortcuts']>, fallback: string) => matchesShortcut(event, shortcuts?.[key], fallback);
      if (matches('focusAddress', 'Ctrl+L')) {
        event.preventDefault();
        setFocused(true);
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (matches('commandPalette', 'Ctrl+K')) {
        event.preventDefault();
        setPalette(true);
      } else if (matches('newTab', 'Ctrl+T')) {
        event.preventDefault();
        bridge.dispatch({ type: 'createTab' });
      } else if (matches('closeTab', 'Ctrl+W')) {
        event.preventDefault();
        const active = state?.tabs.find((tab) => tab.active) ?? state?.tabs[0];
        if (active) bridge.dispatch({ type: 'closeTab', id: active.id });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bridge, state]);
  if (!state) return <div className="boot">Starting Lumen shell…</div>;
  const chrome = new URLSearchParams(window.location.search).get('chrome');
  if (chrome === 'sidebar') return <SidebarChrome state={state} bridge={bridge} />;
  if (chrome === 'toolbar') return <ToolbarChrome state={state} bridge={bridge} />;
  if (chrome === 'settings') return state.panelPage === 'settings' || !state.panelPage
    ? <SettingsChrome state={state} bridge={bridge} />
    : <PagePanel state={state} bridge={bridge} />;
  const active = state.tabs.find((tab) => tab.active) ?? state.tabs[0];
  const activeRoute = parseLumenRoute(active.url);
  const loading = isTabLoading(active, state.isLoading);
  const visibleTabs = state.tabs.filter((tab) => tab.workspaceId === state.activeWorkspaceId);
  const submit = () => {
    const command = addressSubmission(omnibox);
    if (!command) return;
    bridge.dispatch(command);
    setFocused(false);
    inputRef.current?.blur();
  };
  const filteredTabs = state.tabs.filter((tab) => `${tab.title} ${tab.host}`.toLowerCase().includes(query.toLowerCase()));
  const addressDisplay = focused
    ? omnibox
    : (isLumenRoute(active.url) ? active.url : formatCommittedAddress(active));
  const renderViewport = () => {
    if (activeRoute?.shellRendered) {
      return activeRoute.page === 'settings'
        ? <SettingsChrome state={state} bridge={bridge} />
        : <PagePanel state={state} bridge={bridge} />;
    }
    if (activeRoute?.page === 'home') {
      return (
        <div className="page-ghost">
          <div className="page-topline">
            <span><Icon as={Route} size="sm" />lumen://home</span>
            <span>Lumen start page</span>
          </div>
          <h1>Lumen</h1>
          <p>Jump directly to any internal browser page from the address bar or quick links below.</p>
          <div className="not-found-actions">
            {CANONICAL_INTERNAL_ROUTES.filter((route) => route.page !== 'home').map((route) => (
              <Button
                key={route.url}
                variant="secondary"
                onClick={() => bridge.dispatch({ type: 'navigate', url: route.url })}
              >
                {route.title}
              </Button>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="page-ghost">
        <div className="page-topline">
          <span><Icon as={Lock} size="sm" />{active.host}</span>
          <span>{state.engine.sandbox ? 'Sandboxed renderer' : 'Engine protection unavailable'}</span>
        </div>
        <h1>{active.title}</h1>
        <p>WebKitGTK page viewport · {state.engine.memoryMiB ? `${state.engine.memoryMiB} MiB shell estimate` : 'memory unavailable'}</p>
        <div className="page-line" />
        <div className="page-line short" />
      </div>
    );
  };
  return (
    <div
      className={shellClasses(state, `browser-shell layout-${state.layout} sidebar-${state.sidebarSide}`)}
      style={shellStyle(state)}
    >
      <aside className={`sidebar ${state.sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="brand">
          <Icon as={Route} />
          <span>Lumen</span>
          <IconButton
            className="rail-toggle"
            variant="toolbar"
            label={state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => bridge.dispatch({ type: 'setPreference', key: 'sidebarCollapsed', value: !state.sidebarCollapsed })}
          >
            {state.sidebarCollapsed ? <Icon as={PanelLeftOpen} size="sm" /> : <Icon as={PanelLeftClose} size="sm" />}
          </IconButton>
        </div>
        <div className="essentials">
          <div className="section-label">Library</div>
          {[
            { label: 'Bookmarks', icon: Bookmark, type: 'openBookmarks' as const },
            { label: 'History', icon: Clock, type: 'openHistory' as const },
            { label: 'Downloads', icon: Download, type: 'openDownloads' as const },
          ].map((item) => (
            <ListRow key={item.type} className="essential" icon={<Icon as={item.icon} size="sm" />} title={item.label} onClick={() => bridge.dispatch({ type: item.type })} />
          ))}
        </div>
        <div className="tab-list">
          <div className="section-row">
            <span className="section-label">{state.workspaces.find((workspace) => workspace.id === state.activeWorkspaceId)?.name}</span>
            <IconButton label="Create tab" variant="toolbar" onClick={() => bridge.dispatch({ type: 'createTab' })}>
              <Icon as={Plus} size="sm" />
            </IconButton>
          </div>
          {visibleTabs.map((tab) => (
            <TabItem
              key={tab.id}
              tab={tab}
              bridge={bridge}
              isGlobalLoading={state.isLoading}
              onActivate={() => bridge.dispatch({ type: 'activateTab', id: tab.id })}
              onClose={() => bridge.dispatch({ type: 'closeTab', id: tab.id })}
              canClose={state.tabs.length > 1}
            />
          ))}
        </div>
        <div className="sidebar-footer">
          <Button
            variant="ghost"
            className="footer-action"
            title="Downloads"
            onClick={() => bridge.dispatch({ type: 'openDownloads' })}
          >
            <Icon as={Download} size="sm" />
            <span>Downloads</span>
            {state.downloads.length > 0 ? <b>{state.downloads.length}</b> : null}
          </Button>
          <Button
            variant="ghost"
            className="footer-action"
            title="Settings"
            onClick={() => bridge.dispatch({ type: 'openSettings' })}
          >
            <Icon as={Settings} size="sm" />
            <span>Settings</span>
          </Button>
        </div>
      </aside>
      <main className="main-pane">
        <header className={`toolbar${loading ? ' is-loading' : ''}`}>
          <div className="window-controls" aria-label="Window controls">
            <button className="traffic close" aria-label="Close window" title="Close window" onClick={() => bridge.dispatch({ type: 'windowClose' })} />
            <button className="traffic minimize" aria-label="Minimize window" title="Minimize window" onClick={() => bridge.dispatch({ type: 'windowMinimize' })} />
            <button className="traffic maximize" aria-label="Toggle fullscreen" title="Toggle fullscreen" onClick={() => bridge.dispatch({ type: 'windowMaximize' })} />
          </div>
          <div className="toolbar-nav" role="group" aria-label="Navigation">
            <IconButton label="Back" title={state.canBack ? 'Back' : 'No previous page'} variant="toolbar" disabled={!state.canBack} onClick={() => bridge.dispatch({ type: 'back', id: active.id })}>
              <Icon as={ChevronLeft} />
            </IconButton>
            <IconButton label="Forward" title={state.canForward ? 'Forward' : 'No next page'} variant="toolbar" disabled={!state.canForward} onClick={() => bridge.dispatch({ type: 'forward', id: active.id })}>
              <Icon as={ChevronRight} />
            </IconButton>
            <IconButton
              label={loading ? 'Stop' : 'Reload'}
              variant="toolbar"
              active={loading}
              onClick={() => bridge.dispatch({ type: loading ? 'stop' : 'reload', id: active.id } as never)}
            >
              {loading ? <Icon as={X} /> : <Icon as={RotateCw} />}
            </IconButton>
          </div>
          <form className="toolbar-address" onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <TextField
              inputRef={inputRef}
              value={addressDisplay}
              onChange={(event) => setOmnibox(event.target.value)}
              onFocus={() => { setFocused(true); setOmnibox(active.url); }}
              onBlur={() => setFocused(false)}
              aria-label="Address and search"
              placeholder="Search or enter address"
              leading={focused && looksLikeSearchQuery(omnibox) ? <SearchEngineIcon provider={state.searchProvider} /> : <Icon as={Lock} size="sm" />}
              trailing={<><kbd>Ctrl L</kbd><Icon as={ShieldCheck} size="sm" /></>}
              containerClassName={`omnibox${loading ? ' is-loading' : ''}`}
            />
          </form>
          <IconButton label="Open command palette" variant="toolbar" onClick={() => setPalette(true)}>
            <Icon as={Command} />
          </IconButton>
          <IconButton label="Main menu" variant="toolbar" onClick={() => bridge.dispatch({ type: 'openMenu' })}>
            <Icon as={Ellipsis} />
          </IconButton>
        </header>
        {focused ? (
          <Popover label="Address suggestions" role="dialog" className="omnibox-popover">
            <MenuLabel>Search Lumen</MenuLabel>
            <MenuItem onSelect={submit} icon={<Icon as={Search} size="sm" />} shortcut="Enter">
              Search or open {omnibox || 'a URL'}
            </MenuItem>
            <MenuLabel>Open tabs</MenuLabel>
            {state.tabs.slice(0, 4).map((tab) => (
              <ListRow
                key={tab.id}
                icon={<Icon as={Globe} size="sm" />}
                title={tab.title}
                meta={tab.host}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => { bridge.dispatch({ type: 'activateTab', id: tab.id }); setFocused(false); }}
              />
            ))}
          </Popover>
        ) : null}
        <div className="viewport-frame">
          {renderViewport()}
        </div>
        {state.downloads.length > 0 ? <DownloadsPill state={state} bridge={bridge} /> : null}
      </main>
      {palette ? (
        <CommandPalette
          tabs={filteredTabs}
          query={query}
          setQuery={setQuery}
          onClose={() => setPalette(false)}
          onActivate={(id) => { bridge.dispatch({ type: 'activateTab', id }); setPalette(false); }}
          onNewTab={() => { bridge.dispatch({ type: 'createTab' }); setPalette(false); }}
        />
      ) : null}
    </div>
  );
}
