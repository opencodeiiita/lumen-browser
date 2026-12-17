import { Minus, Square, X } from 'lucide-react';
import type { BrowserBridge } from '../../types';
import { Icon, IconButton } from '../../ui';

/** The same window controls in the native toolbar and standalone shell. */
export function WindowControls({ bridge }: { bridge: BrowserBridge }) {
  return (
    <div className="window-controls-box" role="group" aria-label="Window controls">
      <IconButton label="Close window" variant="toolbar" className="window-control-button" onClick={() => bridge.dispatch({ type: 'windowClose' })}>
        <Icon as={X} size="sm" />
      </IconButton>
      <IconButton label="Minimize window" variant="toolbar" className="window-control-button" onClick={() => bridge.dispatch({ type: 'windowMinimize' })}>
        <Icon as={Minus} size="sm" />
      </IconButton>
      <IconButton label="Maximize or restore window" variant="toolbar" className="window-control-button" onClick={() => bridge.dispatch({ type: 'windowMaximize' })}>
        <Icon as={Square} size="xs" />
      </IconButton>
    </div>
  );
}
