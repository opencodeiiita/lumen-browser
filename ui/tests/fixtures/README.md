# Browser chrome regression preview

From `ui/`, run `bun install --frozen-lockfile` and `bun run dev`, then open
`/tests/fixtures/chrome.html` on the development server.

This fixture renders the production `BrowserShell`, `SidebarChrome` and
`ToolbarChrome` components with the repository's seeded `MockBridge`. Its visible
controls exercise System/Light/Dark themes, sidebar side, density, text size and
reduced motion without adding production settings or changing saved profiles.
Use the normal sidebar toggle, tab controls and address field to exercise
collapsed rails, long lists, keyboard focus and full-URL editing.

Check at wide and narrow viewport sizes. The separate iframe deliberately keeps
its own white background and dark text when chrome changes theme. The fixture
is a development entry point and is not imported by the production application.

Native-component preview verifies React layout and bridge command generation;
it does not reproduce GTK window placement, native pointer capture, WebKitGTK
rendering, or the host's auto-hide timers. Verify those with a native Linux build
and a disposable profile before treating them as tested.
