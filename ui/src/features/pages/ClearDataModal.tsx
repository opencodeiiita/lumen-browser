import { AlertTriangle } from 'lucide-react';
import { dataRangeOptions } from '../settings/settingsData';
import { Button, Icon, Modal, Picker } from '../../ui';

export type ClearModalMode = 'history' | 'browsingData' | 'restoreDefaults';
export type BrowsingDataRange = 'hour' | 'day' | 'week' | 'month' | 'all';

const MODAL_META: Record<
  ClearModalMode,
  {
    eyebrow: string;
    label: string;
    title: string;
    description: string;
    removes: readonly string[];
    keeps: string;
    confirmLabel: string;
  }
> = {
  history: {
    eyebrow: 'History',
    label: 'Clear browsing history',
    title: 'Clear browsing history',
    description: 'Removes your visited page records from this profile without touching signed-in sessions.',
    removes: ['Visited page titles and URLs', 'Visit timestamps across all day groups'],
    keeps: 'Cookies, site storage, open tabs and saved bookmarks stay untouched.',
    confirmLabel: 'Clear history',
  },
  browsingData: {
    eyebrow: 'Privacy & Security',
    label: 'Clear browsing data',
    title: 'Clear browsing data',
    description: 'Review what will be cleared for the selected time range before continuing.',
    removes: [
      'Cookies and active site sessions (you may be signed out of websites)',
      'Site storage, local caches and offline application data',
      'Browsing history entries within the chosen range',
    ],
    keeps: 'Saved bookmarks, passwords outside web storage and downloaded files on disk are kept.',
    confirmLabel: 'Clear selected data',
  },
  restoreDefaults: {
    eyebrow: 'Settings',
    label: 'Restore default settings',
    title: 'Restore default settings?',
    description: 'Resets appearance, layout, home page, startup, sidebar, gesture and accessibility preferences to defaults.',
    removes: [
      'Custom theme, accent colour, wallpaper, density and text scaling',
      'Sidebar position, width, minimal chrome and gesture mappings',
    ],
    keeps: 'Your bookmarks, downloads, named sessions and browsing history are not deleted.',
    confirmLabel: 'Restore defaults',
  },
};

export function ClearDataModal({
  mode,
  range = 'all',
  onRangeChange,
  onCancel,
  onConfirm,
}: {
  mode: ClearModalMode;
  range?: BrowsingDataRange;
  onRangeChange?: (range: BrowsingDataRange) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = MODAL_META[mode];
  return (
    <Modal label={copy.label} onClose={onCancel} width={470}>
      <div className="ui-modal__header">
        <div>
          <span className="ui-modal__eyebrow">{copy.eyebrow}</span>
          <h2 className="ui-modal__title">{copy.title}</h2>
          <p className="ui-modal__description">{copy.description}</p>
        </div>
      </div>

      {mode === 'browsingData' && onRangeChange ? (
        <div className="destructive-range">
          <Picker label="Time range" value={range} options={dataRangeOptions} onChange={onRangeChange} />
        </div>
      ) : null}

      <div className="destructive-notice">
        <div className="destructive-notice__head">
          <Icon as={AlertTriangle} size="sm" />
          <strong>What this removes</strong>
        </div>
        <ul>
          {copy.removes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="destructive-notice__keep">{copy.keeps}</p>
      </div>

      <div className="modal-actions">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button variant="primary" className="danger-confirm-btn" onClick={onConfirm}>
          {copy.confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
