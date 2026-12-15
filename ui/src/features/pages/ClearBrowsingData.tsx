import { useState } from 'react';
import type { BrowserBridge, BrowserCommand } from '../../types';
import { Button, Picker, SettingsRow } from '../../ui';
import { dataRangeOptions } from '../settings/settingsData';
import { ConfirmationDialog } from './ConfirmationDialog';

export type DataRange = Extract<BrowserCommand, { type: 'clearBrowsingData' }>['range'];

/** Shared by Settings and Privacy; uses the existing native clearing command. */
export function ClearBrowsingData({ bridge, range, onRangeChange }: { bridge: BrowserBridge; range: DataRange; onRangeChange: (range: DataRange) => void }) {
  const [open, setOpen] = useState(false);
  const rangeLabel = dataRangeOptions.find((option) => option.value === range)?.label ?? 'All time';
  return <>
    <SettingsRow label="Clear browsing data" description="Review history, cookies, site storage and cached web files before clearing.">
      <Picker label="Time range" value={range} options={dataRangeOptions} onChange={onRangeChange} />
      <Button variant="secondary" onClick={() => setOpen(true)}>Review and clear…</Button>
    </SettingsRow>
    {open ? <ConfirmationDialog title="Clear browsing data?" description="This cannot be undone. Clearing cookies and site storage may sign you out of websites." confirmLabel="Clear browsing data"
      onClose={() => setOpen(false)} onConfirm={() => bridge.dispatch({ type: 'clearBrowsingData', range })}>
      <p>Time range: <strong>{rangeLabel}</strong></p>
      <ul><li>Visited-page history</li><li>Cookies and website storage</li><li>Cached website files</li></ul>
      <p>Bookmarks, downloaded files and saved site-permission choices are kept.</p>
    </ConfirmationDialog> : null}
  </>;
}
