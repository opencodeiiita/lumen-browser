pub const DEFAULT_SEARCH_PROVIDER: &str = "https://duckduckgo.com/?q={query}";
pub const HOME_PAGE_URL: &str = "lumen://home";
pub const SETTINGS_PAGE_URL: &str = "lumen://settings";
pub const PRIVACY_PAGE_URL: &str = "lumen://privacy";
pub const DOWNLOADS_PAGE_URL: &str = "lumen://downloads";
pub const HISTORY_PAGE_URL: &str = "lumen://history";
pub const BOOKMARKS_PAGE_URL: &str = "lumen://bookmarks";
pub const ABOUT_PAGE_URL: &str = "lumen://about";

pub const INTERNAL_PAGE_URLS: &[&str] = &[
    HOME_PAGE_URL,
    SETTINGS_PAGE_URL,
    PRIVACY_PAGE_URL,
    DOWNLOADS_PAGE_URL,
    HISTORY_PAGE_URL,
    BOOKMARKS_PAGE_URL,
    ABOUT_PAGE_URL,
];

/// Returns the canonical `lumen://<page>` URL if `input` matches a known internal route
/// (case-insensitive, optional trailing slash).
pub fn canonical_internal_url(input: &str) -> Option<&'static str> {
    let trimmed = input.trim().trim_end_matches('/');
    let lower = trimmed.to_ascii_lowercase();
    INTERNAL_PAGE_URLS.iter().copied().find(|&u| u == lower)
}

mod address;
mod downloads;
mod preferences;
mod profile;
mod session;

pub use address::normalize_address;
pub use downloads::incomplete_download_error;
pub use preferences::Preferences;
pub use profile::{
    decode_data, encode_data, save_data_atomic, Bookmark, HistoryEntry, PersistentData,
};
pub use session::{
    assign_tab_group, choose_lru_victim, decode_session, encode_session, normalize_tab_group,
    save_session_atomic, ClosedTabEntry, DiscardEligibility, NamedSession, SessionState,
    SitePermission, TabResidency, TabState,
};

/// Runs `read` against shared state and returns its result with the borrow released before the
/// caller acts on it.
///
/// Loading a page can synchronously re-enter browser state through a WebKit signal (for example
/// `notify::estimated-load-progress` fired from inside `webkit_web_view_load_uri`). Anything that
/// can trigger such a signal must run after this function returns, never inside the closure, or the
/// re-entrant borrow aborts the process.
pub fn read_then_release<T, R>(state: &std::cell::RefCell<T>, read: impl FnOnce(&T) -> R) -> R {
    read(&state.borrow())
}

#[cfg(test)]
mod borrow_tests {
    use super::read_then_release;
    use std::cell::RefCell;

    #[test]
    fn read_then_release_lets_a_load_callback_re_enter_the_state() {
        let state = RefCell::new(vec![1_u8]);

        // The snapshot is taken and the borrow is released before the caller acts on it, so a
        // callback fired by the action can borrow the same state mutably.
        let snapshot = read_then_release(&state, |values| values.clone());
        state.borrow_mut().extend(snapshot);
        assert_eq!(*state.borrow(), vec![1, 1]);
    }

    #[test]
    fn acting_while_the_borrow_is_held_is_rejected() {
        // This is the ordering that aborted the browser: `with_active` held a shared borrow while
        // `load_url` synchronously fired the progress handler, which took a mutable borrow.
        let state = RefCell::new(vec![1_u8]);
        let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let _held = state.borrow();
            let _ = state.borrow_mut();
        }));
        assert!(
            outcome.is_err(),
            "a mutable borrow while state is borrowed must be rejected"
        );
    }
}
