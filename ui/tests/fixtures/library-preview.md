# Library regression preview

Run the normal Vite dev server from `ui/` and open
`/tests/fixtures/library.html`. The fixture renders production Settings and
library components with the existing MockBridge and visible test controls.

Use populated, empty and long-title datasets; theme/text/motion controls; and
normal page navigation, search, filters and dialogs. The footer records actual
commands dispatched through the bridge. It does not emulate native completion.
All data is disposable and no personal browser profile is used.

The fixture is not imported by the production entry point. MockBridge accepts an
optional cloned initial state solely to make these scenarios repeatable; its
default dataset and the installed app's bridge protocol are unchanged.

Native GTK window behavior, file opening/folder dialogs, WebKit website-data
clearing and persistence require a native Linux run. The preview exercises the
React presentation and command dispatch, without claiming those native outcomes.

## Full-shell shortcut regression

Also verify the production app at `/`, where `BrowserShell` owns the global
command-palette shortcut. The page-only fixture does not mount that listener.

1. Open Settings, press Ctrl+K from a non-text control, and confirm that the page
   search receives focus. Close Settings: the command palette must stay closed.
2. Repeat through Downloads, Privacy & Security, History and Bookmarks.
3. Open a clearing confirmation, press Ctrl+K, and confirm that focus stays in
   the dialog. Cancel and close the page: no command palette should be queued.
4. Back in the browser shell, Ctrl+K must still open the command palette.

The page search claims its handled key at the document before it reaches the
window-level browser shortcut. Other keyboard events retain normal propagation.
