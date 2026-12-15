import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/App';
import { SettingsChrome } from '../../src/features/settings/SettingsChrome';
import { PagePanel } from '../../src/features/pages/PagePanel';
import { MockBridge } from '../../src/mockBridge';
import type { BrowserBridge, BrowserCommand, BrowserState } from '../../src/types';

function sample(scenario: string): Partial<BrowserState> {
  const now = Math.floor(Date.now() / 1000);
  const empty = scenario === 'empty';
  const long = scenario === 'long';
  return {
    settingsOpen: true, panelPage: 'settings', protectionEnabled: true,
    activeSite: empty ? null : 'docs.rs', sitePermissions: [],
    downloads: empty ? [] : [
      { id: 'legacy', name: long ? 'reference-manual-'.repeat(12) + '.pdf' : 'rust-book.pdf', progress: 0.72, bytes: '2.1 / 2.9 MB' },
      { id: 'complete', name: 'lumen-notes.pdf', status: 'complete', progress: 1, bytes: '820 KB' },
      { id: 'failed', name: 'reference.zip', status: 'failed', error: long ? 'Connection interrupted. '.repeat(10) : 'Connection interrupted' },
      { id: 'cancelled', name: 'old-draft.zip', status: 'cancelled', bytes: 'Cancelled by you' },
    ],
    history: empty ? [] : [
      { title: 'Rust ownership guide', url: 'https://doc.rust-lang.org/book/', visited_at: now - 4 * 86400 },
      { title: 'Lumen source', url: 'https://github.com/opencodeiiita/lumen-browser', visited_at: now - 86400 },
      { title: long ? 'Reference documentation — '.repeat(12) : 'Docs.rs reference', url: 'https://docs.rs/', visited_at: now - 300 },
    ],
    bookmarks: empty ? [] : [
      { title: long ? 'Reference documentation and examples — '.repeat(9) : 'Docs.rs reference', url: 'https://docs.rs/', added_at: now },
      { title: 'The Rust Book', url: 'https://doc.rust-lang.org/book/', added_at: now },
      { title: 'Lumen source', url: 'https://github.com/opencodeiiita/lumen-browser', added_at: now },
    ],
  };
}

function Fixture() {
  const [scenario, setScenario] = useState('populated');
  const [state, setState] = useState<BrowserState | null>(null);
  const [commands, setCommands] = useState<string[]>([]);
  const base = useMemo(() => new MockBridge(sample(scenario)), [scenario]);
  const bridge = useMemo<BrowserBridge>(() => ({
    getState: () => base.getState(), subscribe: (listener) => base.subscribe(listener),
    dispatch: async (command) => {
      setCommands((items) => [...items, JSON.stringify(command)].slice(-4));
      await base.dispatch(command);
    },
  }), [base]);
  useEffect(() => { setCommands([]); bridge.getState().then(setState); return bridge.subscribe(setState); }, [bridge]);
  if (!state) return null;
  const preference = (key: string, value: string | boolean) => bridge.dispatch({ type: 'setPreference', key, value });
  const navigate = (value: string) => bridge.dispatch({ type: `open${value}` } as BrowserCommand);
  return <div className="qa-library-layout">
    <header className="qa-library-controls">
      <strong>Library regression preview · seeded MockBridge</strong>
      <label>Page <select aria-label="Preview page" value={state.panelPage === 'privacy' ? 'Privacy' : (state.panelPage ?? 'settings').replace(/^./, (c) => c.toUpperCase())} onChange={(event) => navigate(event.target.value)}>{['Settings', 'Privacy', 'Downloads', 'History', 'Bookmarks'].map((page) => <option key={page}>{page}</option>)}</select></label>
      <label>Data <select aria-label="Preview data" value={scenario} onChange={(event) => setScenario(event.target.value)}><option value="populated">Populated</option><option value="empty">Empty</option><option value="long">Long titles</option></select></label>
      <label>Theme <select aria-label="Preview theme" value={state.theme} onChange={(event) => preference('theme', event.target.value)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
      <label>Text <select aria-label="Preview text size" value={state.textSize ?? 'default'} onChange={(event) => preference('textSize', event.target.value)}><option value="default">Default</option><option value="large">Large</option></select></label>
      <label><input type="checkbox" checked={!!state.reduceMotion} onChange={(event) => preference('reduceMotion', event.target.checked)} /> Reduce motion</label>
    </header>
    <div className="qa-library-preview" key={scenario}>{state.panelPage === 'settings' ? <SettingsChrome state={state} bridge={bridge} /> : <PagePanel state={state} bridge={bridge} />}</div>
    <footer className="qa-library-log"><span>Actual bridge commands</span><output aria-label="Recent bridge commands">{commands.join(' · ') || 'No commands yet'}</output></footer>
  </div>;
}

const style = document.createElement('style');
style.textContent = '#fixture,.qa-library-layout{height:100%;min-height:0}.qa-library-layout{display:flex;flex-direction:column}.qa-library-controls{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;padding:8px 12px;background:#eee;color:#222;font:12px/1.4 system-ui;flex-shrink:0}.qa-library-controls label{display:flex;align-items:center;gap:4px}.qa-library-controls select{font:inherit;color:#222;background:#fff}.qa-library-preview{flex:1;min-height:0;overflow:hidden}.qa-library-log{display:flex;flex-direction:column;gap:2px;padding:5px 12px;background:#eee;color:#222;font:10px/1.3 monospace;flex-shrink:0;max-height:54px;overflow:auto}.qa-library-log output{overflow-wrap:anywhere}';
document.head.appendChild(style);
createRoot(document.getElementById('fixture')!).render(<Fixture />);
