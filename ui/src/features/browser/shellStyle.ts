import type { CSSProperties } from 'react';
import type { BrowserState } from '../../types';
import { accentStyle } from '../../ui';

export function shellClasses(state: BrowserState, base: string) {
  return `${base} theme-${state.theme} density-${state.density} text-size-${state.textSize ?? 'default'}${state.minimalChrome ? ' minimal-chrome' : ''}${state.highContrast ? ' high-contrast' : ''}${state.strongFocus ? ' strong-focus' : ''}${state.reduceMotion ? ' reduce-motion' : ''}`;
}

export function shellStyle(state: BrowserState): CSSProperties {
  const radius = state.cornerRadius ?? 10;
  return {
    ...accentStyle(state.accent),
    '--sidebar-width': `${state.sidebarWidth ?? 240}px`,
    '--sidebar-rail-width': `${state.sidebarCollapsedWidth ?? 52}px`,
    // Match native_chrome::toolbar_height: the native WebView cannot grow itself.
    '--toolbar-height': `${state.textSize === 'large' ? 46 : state.density === 'compact' ? 38 : 44}px`,
    '--corner-tl': `${(state.cornerTopLeft ?? true) ? radius : 0}px`,
    '--corner-tr': `${(state.cornerTopRight ?? true) ? radius : 0}px`,
    '--corner-bl': `${(state.cornerBottomLeft ?? false) ? radius : 0}px`,
    '--corner-br': `${(state.cornerBottomRight ?? false) ? radius : 0}px`,
  } as CSSProperties;
}
