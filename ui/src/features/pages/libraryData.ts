import type { Download } from '../../types';

/** Old download snapshots have progress/done without a status field. */
export function downloadStatus(item: Download): NonNullable<Download['status']> {
  return item.status ?? (item.done ? 'complete' : 'downloading');
}

export function downloadProgress(item: Download): number {
  const progress = item.progress ?? 0;
  return Number.isFinite(progress) ? Math.round(Math.min(1, Math.max(0, progress)) * 100) : 0;
}

export const downloadLabels: Record<NonNullable<Download['status']>, string> = {
  downloading: 'Downloading', complete: 'Completed', failed: 'Failed', cancelled: 'Cancelled',
};

export function bookmarkHost(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, '') || 'Other'; } catch { return 'Other'; }
}
