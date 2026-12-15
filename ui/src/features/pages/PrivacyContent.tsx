import { Database, Lock, Shield, ShieldCheck } from 'lucide-react';
import type { BrowserBridge, BrowserState } from '../../types';
import { Button, Icon, SettingsRow, Switch } from '../../ui';
import { SettingCard } from '../settings/SettingsComponents';
import { ClearBrowsingData } from './ClearBrowsingData';
import type { DataRange } from './ClearBrowsingData';
import { EmptyState } from './EmptyState';

export function PrivacyContent({ state, bridge, query = '', range, onRangeChange }: {
  state: BrowserState; bridge: BrowserBridge; query?: string; range: DataRange; onRangeChange: (range: DataRange) => void;
}) {
  const needle = query.trim().toLowerCase();
  const matches = (value: string) => !needle || value.toLowerCase().includes(needle);
  const protection = matches(`tracking protection filtering exceptions ${state.activeSite ?? ''} ${(state.protectionExceptions ?? []).join(' ')}`);
  const permissions = (['camera', 'microphone', 'location', 'notifications'] as const).filter((permission) => matches(`${permission} site permissions ${state.activeSite ?? ''}`));
  const data = matches('browsing data clear history cookies website storage cached files time range');
  const siteData = matches('site data inspect website storage');
  const stats = [
    ['Tracking protection', state.protectionEnabled ? 'Active' : 'Paused', ShieldCheck],
    ['Trackers blocked', state.engine.trackerCount ?? 'Unavailable', Shield],
    ['Sandboxed renderer', state.engine.sandbox ? 'On' : 'Unavailable', Lock],
    ['Active site', state.activeSite ?? 'No active site', Database],
  ] as const;
  return <div className="privacy-page">
    {!needle ? <dl className="stat-grid">{stats.map(([label, value, StatIcon]) => <div className="stat-card" key={label}>
      <span className="stat-card__icon"><Icon as={StatIcon} size="md" /></span><div><dt>{label}</dt><dd title={String(value)}>{value}</dd></div>
    </div>)}</dl> : <p className="library-result-summary" role="status">Privacy settings matching “{query.trim()}”</p>}
    {protection ? <SettingCard title="Protection" description="Filtering applies to eligible pages as they load.">
      <SettingsRow label="Tracking protection" description="Manage filtering across supported websites.">
        <Switch checked={!!state.protectionEnabled} onChange={(enabled) => bridge.dispatch({ type: 'setProtectionEnabled', enabled })} label="Tracking protection" />
      </SettingsRow>
      {state.activeSite ? <SettingsRow label={`Exception for ${state.activeSite}`} description="Allow this site to load without filtering.">
        <Switch checked={!!state.protectionExceptions?.includes(state.activeSite)} onChange={(enabled) => bridge.dispatch({ type: 'setSiteProtectionException', site: state.activeSite!, enabled })} label={`Disable protection for ${state.activeSite}`} />
      </SettingsRow> : null}
      {(state.protectionExceptions ?? []).filter((site) => site !== state.activeSite).map((site) => <SettingsRow key={site} label={site} description="Filtering is disabled for this site.">
        <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'setSiteProtectionException', site, enabled: false })}>Remove exception</Button>
      </SettingsRow>)}
    </SettingCard> : null}
    {permissions.length ? <SettingCard title="Site permissions" description={state.activeSite ? `Choices for ${state.activeSite}. Permissions are blocked unless allowed.` : 'Open a website to review its permission choices.'}>
      {state.activeSite ? permissions.map((permission) => {
        const allowed = !!state.sitePermissions?.some((item) => item.site === state.activeSite && item.permission === permission && item.allowed);
        const label = permission[0].toUpperCase() + permission.slice(1);
        return <SettingsRow key={permission} label={label} description={allowed ? 'Allowed for this site.' : 'Blocked for this site.'}>
          <Switch checked={allowed} onChange={(enabled) => bridge.dispatch({ type: 'setSitePermission', site: state.activeSite!, permission, allowed: enabled })} label={`${label} for ${state.activeSite}`} />
        </SettingsRow>;
      }) : <p className="inline-empty">No active website. Stored choices are unchanged.</p>}
    </SettingCard> : null}
    {data || siteData ? <SettingCard title="Browsing data" description="History-only deletion is available separately on the History page.">
      {data ? <ClearBrowsingData bridge={bridge} range={range} onRangeChange={onRangeChange} /> : null}
      {siteData ? <SettingsRow label="Site data" description="Inspect stored website data before choosing what to remove.">
        <Button variant="secondary" onClick={() => bridge.dispatch({ type: 'openSiteData' })}>Inspect site data</Button>
      </SettingsRow> : null}
    </SettingCard> : null}
    {!protection && !permissions.length && !data && !siteData ? <EmptyState icon={<Icon as={ShieldCheck} size="lg" />} title="No matching privacy settings" description="Try a site name, permission, cookies or tracking protection." /> : null}
  </div>;
}
