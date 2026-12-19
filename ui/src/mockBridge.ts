import type { BrowserBridge, BrowserCommand, BrowserState, BrowserTab } from './types';
import { normalizeMockAddress } from './addressSubmission';
import {
  LUMEN_ABOUT_URL,
  LUMEN_BOOKMARKS_URL,
  LUMEN_DOWNLOADS_URL,
  LUMEN_HISTORY_URL,
  LUMEN_HOME_URL,
  LUMEN_PRIVACY_URL,
  LUMEN_SETTINGS_URL,
  parseLumenRoute,
} from './internalRoutes';

interface TabHistoryEntry {
  entries: string[];
  index: number;
}

const nowSec = Math.floor(Date.now() / 1000);

const seed: BrowserState = {
  version: '0.0.5',
  tabs: [
    { id: 'home', title: 'Home', host: LUMEN_HOME_URL, url: LUMEN_HOME_URL, workspaceId: 'research', pinned: true },
    { id: 'github', title: 'GitHub', host: 'github.com', url: 'https://github.com', workspaceId: 'research' },
    { id: 'docs', title: 'Rust ownership — Docs', host: 'docs.rs', url: 'https://docs.rs', workspaceId: 'research', active: true },
    { id: 'local', title: 'Localhost', host: 'localhost', url: 'http://localhost:3000', workspaceId: 'work', status: 'unread' },
    { id: 'rust', title: 'The Rust Book', host: 'doc.rust-lang.org', url: 'https://doc.rust-lang.org/book', workspaceId: 'research' },
  ],
  workspaces: [{ id: 'research', name: 'Research', color: '#007AFF' }, { id: 'work', name: 'Work', color: '#22C55E' }],
  activeWorkspaceId: 'research',
  canBack: false,
  canForward: false,
  isLoading: false,
  isPrivate: false,
  sidebarCollapsed: false,
  sidebarRevealed: false,
  sidebarCollapsedWidth: 36,
  layout: 'vertical',
  theme: 'dark',
  accent: '#007AFF',
  sidebarSide: 'left',
  density: 'comfortable',
  textSize: 'default',
  searchProvider: 'https://duckduckgo.com/?q={query}',
  restoreTabs: true,
  homeWallpaper: '',
  homeFavoritesMode: 'hover',
  homeHistoryMode: 'hover',
  homeShowFavorites: true,
  homeShowHistory: true,
  customWallpapers: [],
  settingsOpen: false,
  panelPage: 'settings',
  minimalChrome: false,
  cornerRadius: 10,
  cornerTopLeft: true,
  cornerTopRight: true,
  cornerBottomLeft: false,
  cornerBottomRight: false,
  reduceMotion: false,
  highContrast: false,
  strongFocus: false,
  gestures: { left: 'none', right: 'none', up: 'none', down: 'none' },
  downloadsDirectory: '',
  askDownloadLocation: false,
  recentlyClosedCount: 2,
  protectionEnabled: true,
  activeSite: 'docs.rs',
  protectionExceptions: [],
  sitePermissions: [],
  bookmarks: [
    { title: 'Rust Documentation', url: 'https://docs.rs', added_at: nowSec - 86400 },
    { title: 'GitHub', url: 'https://github.com', added_at: nowSec - 43200 },
    { title: 'The Rust Book', url: 'https://doc.rust-lang.org/book', added_at: nowSec - 7200 },
  ],
  history: [
    { title: 'The Rust Book', url: 'https://doc.rust-lang.org/book', visited_at: nowSec - 3600 },
    { title: 'GitHub', url: 'https://github.com', visited_at: nowSec - 1800 },
    { title: 'Rust ownership — Docs', url: 'https://docs.rs', visited_at: nowSec - 300 },
  ],
  keyboardShortcuts: { focusAddress: 'Ctrl+L', commandPalette: 'Ctrl+K', newTab: 'Ctrl+T', closeTab: 'Ctrl+W' },
  downloads: [{ id: '1', name: 'rust-book.pdf', progress: 0.72, bytes: '2.1 / 2.9 MB', status: 'downloading' }],
  engine: { trackerCount: 12, sandbox: true, memoryMiB: 261 },
};

function metadataForUrl(url: string): { url: string; host: string; title: string } {
  const internal = parseLumenRoute(url);
  if (internal) {
    return { url: internal.canonicalUrl, host: internal.canonicalUrl, title: internal.title };
  }
  try {
    const parsed = new URL(url);
    const host = parsed.host || url;
    return { url, host, title: host };
  } catch {
    return { url, host: url, title: url };
  }
}

export class MockBridge implements BrowserBridge {
  private state = structuredClone(seed);
  private tabHistory = new Map<string, TabHistoryEntry>();
  private listeners = new Set<(state: BrowserState) => void>();

  constructor() {
    for (const tab of this.state.tabs) {
      this.tabHistory.set(tab.id, { entries: [tab.url], index: 0 });
    }
    this.syncActiveMetadata();
  }

  async getState() { return structuredClone(this.state); }
  subscribe(listener: (state: BrowserState) => void) { this.listeners.add(listener); return () => this.listeners.delete(listener); }

  private ensureHistory(tab: BrowserTab): TabHistoryEntry {
    let record = this.tabHistory.get(tab.id);
    if (!record) {
      record = { entries: [tab.url], index: 0 };
      this.tabHistory.set(tab.id, record);
    }
    return record;
  }

  private applyUrlToTab(tab: BrowserTab, url: string, recordHistory: boolean) {
    const meta = metadataForUrl(url);
    tab.url = meta.url;
    tab.host = meta.host;
    tab.title = meta.title;
    if (recordHistory) {
      const history = this.ensureHistory(tab);
      if (history.entries[history.index] !== meta.url) {
        history.entries = history.entries.slice(0, history.index + 1);
        history.entries.push(meta.url);
        history.index = history.entries.length - 1;
      }
    }
    if (!meta.url.startsWith('lumen://')) {
      const list = this.state.history ?? [];
      if (list[list.length - 1]?.url !== meta.url) {
        this.state.history = [...list, { title: meta.title, url: meta.url, visited_at: Math.floor(Date.now() / 1000) }];
      }
    }
    this.syncActiveMetadata();
  }

  private syncActiveMetadata() {
    const active = this.state.tabs.find((tab) => tab.active) ?? this.state.tabs[0];
    if (!active) return;
    const history = this.ensureHistory(active);
    this.state.canBack = history.index > 0;
    this.state.canForward = history.index + 1 < history.entries.length;
    const internal = parseLumenRoute(active.url);
    if (internal && internal.shellRendered) {
      this.state.settingsOpen = true;
      this.state.panelPage = internal.page;
      this.state.activeSite = null;
    } else {
      this.state.settingsOpen = false;
      try {
        const parsed = new URL(active.url);
        this.state.activeSite = parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.hostname : null;
      } catch {
        this.state.activeSite = null;
      }
    }
  }

  async dispatch(command: BrowserCommand) {
    const active = this.state.tabs.find((tab) => tab.active) ?? this.state.tabs[0];
    switch (command.type) {
      case 'activateTab': {
        this.state.tabs = this.state.tabs.map((tab) => ({ ...tab, active: tab.id === command.id }));
        this.syncActiveMetadata();
        break;
      }
      case 'closeTab': {
        if (this.state.tabs.length > 1) {
          this.state.tabs = this.state.tabs.filter((tab) => tab.id !== command.id);
          this.tabHistory.delete(command.id);
        }
        if (!this.state.tabs.some((tab) => tab.active)) this.state.tabs[0].active = true;
        this.syncActiveMetadata();
        break;
      }
      case 'togglePinned': {
        const tab = this.state.tabs.find((candidate) => candidate.id === command.id);
        if (tab) tab.pinned = !tab.pinned;
        break;
      }
      case 'setTabGroup': {
        const tab = this.state.tabs.find((candidate) => candidate.id === command.id);
        if (tab) tab.group = command.name;
        break;
      }
      case 'createTab': {
        const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const target = command.url ? (normalizeMockAddress(command.url, this.state.searchProvider) ?? LUMEN_HOME_URL) : LUMEN_HOME_URL;
        const meta = metadataForUrl(target);
        this.state.tabs = this.state.tabs.map((tab) => ({ ...tab, active: false }));
        const created: BrowserTab = {
          id,
          title: meta.title,
          host: meta.host,
          url: meta.url,
          workspaceId: this.state.activeWorkspaceId,
          active: true,
        };
        this.state.tabs.push(created);
        this.tabHistory.set(id, { entries: [meta.url], index: 0 });
        this.syncActiveMetadata();
        break;
      }
      case 'navigate': {
        if (active) {
          const url = normalizeMockAddress(command.url, this.state.searchProvider);
          if (url) this.applyUrlToTab(active, url, true);
        }
        break;
      }
      case 'reload': {
        const tab = this.state.tabs.find((candidate) => candidate.id === command.id) ?? active;
        if (tab) {
          const internal = parseLumenRoute(tab.url);
          if (internal && internal.shellRendered) {
            this.syncActiveMetadata();
          } else {
            tab.loading = true;
            this.state.isLoading = true;
            const timer = typeof window !== 'undefined' ? window.setTimeout : setTimeout;
            timer(() => {
              tab.loading = false;
              this.state.isLoading = false;
              this.emit();
            }, 300);
          }
        }
        break;
      }
      case 'back': {
        const tab = this.state.tabs.find((candidate) => candidate.id === command.id) ?? active;
        if (tab) {
          const history = this.ensureHistory(tab);
          if (history.index > 0) {
            history.index -= 1;
            this.applyUrlToTab(tab, history.entries[history.index], false);
          }
        }
        break;
      }
      case 'forward': {
        const tab = this.state.tabs.find((candidate) => candidate.id === command.id) ?? active;
        if (tab) {
          const history = this.ensureHistory(tab);
          if (history.index + 1 < history.entries.length) {
            history.index += 1;
            this.applyUrlToTab(tab, history.entries[history.index], false);
          }
        }
        break;
      }
      case 'stop': this.state.isLoading = false; break;
      case 'setPreference': {
        const key = command.key as keyof BrowserState;
        if (key === 'theme') this.state.theme = command.value as BrowserState['theme'];
        else if (key === 'layout') this.state.layout = command.value as BrowserState['layout'];
        else if (key === 'accent') this.state.accent = String(command.value);
        else if (key === 'sidebarSide') this.state.sidebarSide = command.value as BrowserState['sidebarSide'];
        else if (key === 'density') this.state.density = command.value as BrowserState['density'];
        else if (key === 'textSize') this.state.textSize = command.value as BrowserState['textSize'];
        else if (key === 'reduceMotion') this.state.reduceMotion = Boolean(command.value);
        else if (key === 'highContrast') this.state.highContrast = Boolean(command.value);
        else if (key === 'strongFocus') this.state.strongFocus = Boolean(command.value);
        else if (key === 'downloadsDirectory') this.state.downloadsDirectory = String(command.value);
        else if (key === 'askDownloadLocation') this.state.askDownloadLocation = Boolean(command.value);
        else if (command.key === 'shortcutFocusAddress' && this.state.keyboardShortcuts) this.state.keyboardShortcuts.focusAddress = String(command.value);
        else if (command.key === 'shortcutCommandPalette' && this.state.keyboardShortcuts) this.state.keyboardShortcuts.commandPalette = String(command.value);
        else if (command.key === 'shortcutNewTab' && this.state.keyboardShortcuts) this.state.keyboardShortcuts.newTab = String(command.value);
        else if (command.key === 'shortcutCloseTab' && this.state.keyboardShortcuts) this.state.keyboardShortcuts.closeTab = String(command.value);
        else if (key.startsWith('gesture') && this.state.gestures) {
          const direction = key.slice('gesture'.length).toLowerCase() as keyof NonNullable<BrowserState['gestures']>;
          this.state.gestures[direction] = String(command.value);
        }
        else if (key === 'sidebarCollapsed') this.state.sidebarCollapsed = Boolean(command.value);
        else if (key === 'sidebarHover') this.state.sidebarHover = Boolean(command.value);
        else if (key === 'sidebarWidth') this.state.sidebarWidth = Number(command.value);
        else if (key === 'sidebarCollapsedWidth') this.state.sidebarCollapsedWidth = Number(command.value);
        else if (key === 'addressHover') this.state.addressHover = Boolean(command.value);
        else if (key === 'minimalChrome' || command.key === 'minimalLumen') this.state.minimalChrome = Boolean(command.value);
        else if (key === 'cornerRadius') this.state.cornerRadius = Number(command.value);
        else if (key === 'cornerTopLeft') this.state.cornerTopLeft = Boolean(command.value);
        else if (key === 'cornerTopRight') this.state.cornerTopRight = Boolean(command.value);
        else if (key === 'cornerBottomLeft') this.state.cornerBottomLeft = Boolean(command.value);
        else if (key === 'cornerBottomRight') this.state.cornerBottomRight = Boolean(command.value);
        else if (command.key === 'roundedCorners') {
          const enabled = Boolean(command.value);
          this.state.cornerTopLeft = enabled;
          this.state.cornerTopRight = enabled;
          this.state.cornerBottomLeft = enabled;
          this.state.cornerBottomRight = enabled;
        }
        else if (key === 'searchProvider') this.state.searchProvider = String(command.value);
        else if (key === 'restoreTabs') this.state.restoreTabs = Boolean(command.value);
        else if (key === 'homeWallpaper') this.state.homeWallpaper = String(command.value);
        else if (key === 'homeFavoritesMode') this.state.homeFavoritesMode = command.value as BrowserState['homeFavoritesMode'];
        else if (key === 'homeHistoryMode') this.state.homeHistoryMode = command.value as BrowserState['homeHistoryMode'];
        else if (key === 'homeShowFavorites') {
          const on = Boolean(command.value);
          this.state.homeShowFavorites = on;
          this.state.homeFavoritesMode = on ? 'hover' : 'off';
        }
        else if (key === 'homeShowHistory') {
          const on = Boolean(command.value);
          this.state.homeShowHistory = on;
          this.state.homeHistoryMode = on ? 'hover' : 'off';
        }
        else if (key === 'transparency') this.state.transparency = Boolean(command.value);
        break;
      }
      case 'toggleDevTools': break;
      case 'openSettings': if (active) this.applyUrlToTab(active, LUMEN_SETTINGS_URL, true); break;
      case 'openDownloads': if (active) this.applyUrlToTab(active, LUMEN_DOWNLOADS_URL, true); break;
      case 'openDownloadsFolder': break;
      case 'openPrivacy': if (active) this.applyUrlToTab(active, LUMEN_PRIVACY_URL, true); break;
      case 'openHistory': if (active) this.applyUrlToTab(active, LUMEN_HISTORY_URL, true); break;
      case 'openBookmarks': if (active) this.applyUrlToTab(active, LUMEN_BOOKMARKS_URL, true); break;
      case 'openAbout': if (active) this.applyUrlToTab(active, LUMEN_ABOUT_URL, true); break;
      case 'restoreClosedTab': this.state.recentlyClosedCount = Math.max(0, (this.state.recentlyClosedCount ?? 1) - 1); break;
      case 'saveNamedSession': {
        const session = { name: command.name, tabs: this.state.tabs.map(({ title, url, pinned, group }) => ({ title, url, pinned: !!pinned, group })) };
        this.state.namedSessions = [...(this.state.namedSessions ?? []).filter((item) => item.name !== command.name), session];
        break;
      }
      case 'restoreNamedSession': {
        const session = this.state.namedSessions?.find((item) => item.name === command.name);
        session?.tabs.forEach((tab) => {
          const id = `restore-${Date.now()}-${this.state.tabs.length}`;
          const meta = metadataForUrl(tab.url);
          this.state.tabs.push({ ...tab, id, host: meta.host, url: meta.url, title: tab.title || meta.title, workspaceId: this.state.activeWorkspaceId });
          this.tabHistory.set(id, { entries: [meta.url], index: 0 });
        });
        break;
      }
      case 'deleteNamedSession': this.state.namedSessions = (this.state.namedSessions ?? []).filter((item) => item.name !== command.name); break;
      case 'clearHistory': this.state.history = []; break;
      case 'clearBrowsingData': this.state.history = []; break;
      case 'removeBookmark': this.state.bookmarks = (this.state.bookmarks ?? []).filter((item) => item.url !== command.url); break;
      case 'importBookmarks': this.state.bookmarks = [...(this.state.bookmarks ?? []), ...command.items.map((item) => ({ ...item, added_at: Date.now() }))]; break;
      case 'setProtectionEnabled': this.state.protectionEnabled = command.enabled; break;
      case 'setSitePermission': {
        const permissions = this.state.sitePermissions ?? [];
        const existing = permissions.find((item) => item.site === command.site && item.permission === command.permission);
        if (existing) existing.allowed = command.allowed;
        else permissions.push({ site: command.site, permission: command.permission, allowed: command.allowed });
        this.state.sitePermissions = permissions;
        break;
      }
      case 'setSiteProtectionException': {
        const exceptions = this.state.protectionExceptions ?? [];
        this.state.protectionExceptions = command.enabled ? [...new Set([...exceptions, command.site])] : exceptions.filter((site) => site !== command.site);
        break;
      }
      case 'openSiteData': break;
      case 'closeSettings': {
        if (active) {
          const history = this.ensureHistory(active);
          if (history.index > 0) {
            history.index -= 1;
            this.applyUrlToTab(active, history.entries[history.index], false);
          } else {
            this.applyUrlToTab(active, LUMEN_HOME_URL, true);
          }
        }
        break;
      }
    }
    this.emit();
  }
  private emit() { const snapshot = structuredClone(this.state); this.listeners.forEach((listener) => listener(snapshot)); }
}
