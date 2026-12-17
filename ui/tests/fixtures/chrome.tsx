import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserShell } from '../../src/App';
import { SidebarChrome } from '../../src/features/browser/SidebarChrome';
import { ToolbarChrome } from '../../src/features/browser/ToolbarChrome';
import { MockBridge } from '../../src/mockBridge';
import type { BrowserState } from '../../src/types';

// Development-only fixture: actual production components, seeded repository bridge.
// Open /tests/fixtures/chrome.html with the normal Vite development server.
const bridge = new MockBridge();
const page = '<!doctype html><html lang="en"><title>Independent page</title><body style="margin:32px;background:#fff;color:#202225;font:16px/1.6 system-ui"><h1>Independent page</h1><p>This document keeps its own colours while browser chrome changes theme.</p><a href="#section">A page link</a></body></html>';

function Fixture() {
  const [state, setState] = useState<BrowserState | null>(null);
  const [mode, setMode] = useState('shell');
  useEffect(() => { bridge.getState().then(setState); return bridge.subscribe(setState); }, []);
  if (!state) return null;
  const preference = (key: string, value: string | boolean) => bridge.dispatch({ type: 'setPreference', key, value });
  return (
    <div className="qa-layout">
      <header className="qa-controls">
        <strong>Chrome regression preview · seeded data</strong>
        <label>Preview <select aria-label="Preview" value={mode} onChange={(event) => setMode(event.target.value)}><option value="shell">Browser shell</option><option value="native">Native chrome components</option></select></label>
        <label>Theme <select aria-label="Theme" value={state.theme} onChange={(event) => preference('theme', event.target.value)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
        <label>Sidebar <select aria-label="Sidebar side" value={state.sidebarSide} onChange={(event) => preference('sidebarSide', event.target.value)}><option value="left">Left</option><option value="right">Right</option></select></label>
        <label>Density <select aria-label="Density" value={state.density} onChange={(event) => preference('density', event.target.value)}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
        <label>Text <select aria-label="Text size" value={state.textSize ?? 'default'} onChange={(event) => preference('textSize', event.target.value)}><option value="default">Default</option><option value="large">Large</option></select></label>
        <label><input aria-label="Reduced motion" type="checkbox" checked={!!state.reduceMotion} onChange={(event) => preference('reduceMotion', event.target.checked)} /> Reduced motion</label>
      </header>
      <div className="qa-preview">
        {mode === 'shell' ? <BrowserShell bridge={bridge} /> : (
          <div className="qa-native">
            <ToolbarChrome state={state} bridge={bridge} />
            <div className="qa-native-body" style={{ flexDirection: state.sidebarSide === 'right' ? 'row-reverse' : 'row' }}>
              <div className="qa-native-sidebar" style={{ width: state.sidebarCollapsed ? state.sidebarCollapsedWidth ?? 36 : state.sidebarWidth ?? 240 }}><SidebarChrome state={state} bridge={bridge} /></div>
              <iframe title="Independent webpage" srcDoc={page} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const style = document.createElement('style');
style.textContent = `
  #fixture,.qa-layout{height:100%;min-height:0}
  .qa-layout{display:flex;flex-direction:column}
  .qa-controls{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;flex-shrink:0;padding:8px 12px;background:#eee;color:#222;font:12px/1.4 system-ui}
  .qa-controls label{display:flex;align-items:center;gap:4px}.qa-controls select{max-width:180px;color:#222;background:#fff;font:inherit}
  .qa-preview{flex:1;min-height:0;overflow:hidden}
  .qa-native{display:flex;flex-direction:column;height:100%;min-height:0;background:#ddd}
  .qa-native-body{display:flex;flex:1;min-height:0}.qa-native-sidebar{flex-shrink:0;height:100%;overflow:hidden}
  .qa-native iframe{flex:1;min-width:0;border:0;background:#fff}
`;
document.head.appendChild(style);
createRoot(document.getElementById('fixture')!).render(<Fixture />);
