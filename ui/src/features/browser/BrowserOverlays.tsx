import type { CSSProperties } from 'react';
import { Download, Globe, Plus, Search, X } from 'lucide-react';
import type { BrowserBridge, BrowserState, BrowserTab } from '../../types';
import { Icon, IconButton, ListRow, MenuLabel, Modal, TextField } from '../../ui';

export function CommandPalette({ tabs, query, setQuery, onClose, onActivate, onNewTab }: { tabs: BrowserTab[]; query: string; setQuery: (v: string) => void; onClose: () => void; onActivate: (id: string) => void; onNewTab: () => void }) {
  const filteredTabs = tabs.filter((tab) => `${tab.title} ${tab.host} ${tab.url}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Modal label="Command palette" onClose={onClose} className="ui-modal-palette palette">
      <TextField
        containerClassName="palette-search"
        leading={<Icon as={Search} size="lg" />}
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search commands and open tabs"
        aria-label="Search commands and open tabs"
      />
      <MenuLabel>{query.trim() ? 'Matching tabs' : 'Open tabs'}</MenuLabel>
      {filteredTabs.map((tab) => (
        <ListRow key={tab.id} icon={<Icon as={Globe} size="sm" />} title={tab.title} meta={tab.host} trailing={<kbd className="ui-kbd">↵</kbd>} onClick={() => onActivate(tab.id)} />
      ))}
      {filteredTabs.length === 0 ? <p className="palette-empty">No open tabs match “{query}”.</p> : null}
      <MenuLabel>Actions</MenuLabel>
      <ListRow icon={<Icon as={Plus} size="sm" />} title="New tab" trailing={<kbd className="ui-kbd">Ctrl T</kbd>} onClick={onNewTab} />
    </Modal>
  );
}

export function DownloadsPill({ state, bridge }: { state: BrowserState; bridge: BrowserBridge }) {
  const download = state.downloads[0];
  return (
    <div className="downloads-pill">
      <div className="progress-ring" style={{ '--progress': `${(download.progress ?? 0) * 360}deg` } as CSSProperties}>
        <Icon as={Download} size="sm" />
      </div>
      <div>
        <b>{download.name}</b>
        <small>{download.bytes} · {Math.round((download.progress ?? 0) * 100)}%</small>
      </div>
      <IconButton label="Dismiss download" size="sm" onClick={() => bridge.dispatch({ type: 'dismissDownload', id: download.id })}>
        <Icon as={X} size="xs" />
      </IconButton>
    </div>
  );
}
