use serde::{Deserialize, Serialize};

pub const HOME_PAGE_URL: &str = "lumen://home";
pub const SETTINGS_PAGE_URL: &str = "lumen://settings";
pub const PRIVACY_PAGE_URL: &str = "lumen://privacy";
pub const DOWNLOADS_PAGE_URL: &str = "lumen://downloads";
pub const HISTORY_PAGE_URL: &str = "lumen://history";
pub const BOOKMARKS_PAGE_URL: &str = "lumen://bookmarks";
pub const ABOUT_PAGE_URL: &str = "lumen://about";

pub const CANONICAL_INTERNAL_ROUTES: [&str; 7] = [
    HOME_PAGE_URL,
    SETTINGS_PAGE_URL,
    PRIVACY_PAGE_URL,
    DOWNLOADS_PAGE_URL,
    HISTORY_PAGE_URL,
    BOOKMARKS_PAGE_URL,
    ABOUT_PAGE_URL,
];

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum InternalRoute {
    Home,
    Settings,
    Privacy,
    Downloads,
    History,
    Bookmarks,
    About,
    NotFound { requested: String },
}

impl InternalRoute {
    pub fn parse(input: &str) -> Option<Self> {
        let trimmed = input.trim();
        let remainder = strip_lumen_scheme(trimmed)?;
        let sanitized = canonicalize_unknown_remainder(remainder);
        let (host_part, rest) = split_host_and_rest(remainder);
        let host = host_part.to_ascii_lowercase();
        let trimmed_rest = rest.trim_end_matches('/');

        if trimmed_rest.is_empty() {
            return Some(match host.as_str() {
                "home" => Self::Home,
                "settings" => Self::Settings,
                "privacy" => Self::Privacy,
                "downloads" => Self::Downloads,
                "history" => Self::History,
                "bookmarks" => Self::Bookmarks,
                "about" => Self::About,
                _ => Self::NotFound {
                    requested: format!("lumen://{sanitized}"),
                },
            });
        }

        Some(Self::NotFound {
            requested: format!("lumen://{sanitized}"),
        })
    }

    pub fn canonical_url(&self) -> String {
        match self {
            Self::Home => HOME_PAGE_URL.into(),
            Self::Settings => SETTINGS_PAGE_URL.into(),
            Self::Privacy => PRIVACY_PAGE_URL.into(),
            Self::Downloads => DOWNLOADS_PAGE_URL.into(),
            Self::History => HISTORY_PAGE_URL.into(),
            Self::Bookmarks => BOOKMARKS_PAGE_URL.into(),
            Self::About => ABOUT_PAGE_URL.into(),
            Self::NotFound { requested } => requested.clone(),
        }
    }

    pub fn title(&self) -> &'static str {
        match self {
            Self::Home => "Home",
            Self::Settings => "Settings",
            Self::Privacy => "Privacy & Security",
            Self::Downloads => "Downloads",
            Self::History => "History",
            Self::Bookmarks => "Bookmarks",
            Self::About => "About Lumen",
            Self::NotFound { .. } => "Page not found",
        }
    }

    pub fn panel_key(&self) -> Option<&'static str> {
        match self {
            Self::Home => None,
            Self::Settings => Some("settings"),
            Self::Privacy => Some("privacy"),
            Self::Downloads => Some("downloads"),
            Self::History => Some("history"),
            Self::Bookmarks => Some("bookmarks"),
            Self::About => Some("about"),
            Self::NotFound { .. } => Some("not-found"),
        }
    }

    pub fn is_shell_rendered(&self) -> bool {
        !matches!(self, Self::Home)
    }

    pub fn is_known(&self) -> bool {
        !matches!(self, Self::NotFound { .. })
    }
}

fn strip_lumen_scheme(input: &str) -> Option<&str> {
    let prefix = input.get(..8)?;
    if prefix.eq_ignore_ascii_case("lumen://") {
        Some(&input[8..])
    } else {
        None
    }
}

fn split_host_and_rest(remainder: &str) -> (&str, &str) {
    match remainder.find(['/', '?', '#']) {
        Some(index) => (&remainder[..index], &remainder[index..]),
        None => (remainder, ""),
    }
}

fn canonicalize_unknown_remainder(remainder: &str) -> String {
    let cleaned: String = remainder
        .trim()
        .chars()
        .filter(|ch| !ch.is_control())
        .take(256)
        .collect();
    let (host, rest) = split_host_and_rest(&cleaned);
    let host_lower = host.to_ascii_lowercase();
    let trimmed_rest = rest.trim_end_matches('/');
    format!("{host_lower}{trimmed_rest}")
}

pub fn is_lumen_url(url: &str) -> bool {
    InternalRoute::parse(url).is_some()
}

pub fn is_shell_internal_url(url: &str) -> bool {
    InternalRoute::parse(url).is_some_and(|route| route.is_shell_rendered())
}

pub fn is_lumen_shell_url(url: &str) -> bool {
    url.trim()
        .get(..14)
        .is_some_and(|prefix| prefix.eq_ignore_ascii_case("lumen-shell://"))
}

/// Enforces origin and scheme isolation for page-initiated navigations.
/// Remote and local fixture pages must never navigate into `lumen://` or `lumen-shell://`
/// routes unless initiated by trusted browser chrome code.
pub fn can_page_navigate_to(
    source_url: &str,
    target_url: &str,
    trusted_internal_navigation: bool,
) -> bool {
    let target = target_url.trim();
    if is_lumen_shell_url(target) {
        return false;
    }
    let source = source_url.trim();
    let source_lower = source.to_ascii_lowercase();
    let target_lower = target.to_ascii_lowercase();
    let from_remote =
        source_lower.starts_with("http://") || source_lower.starts_with("https://");

    if from_remote && target_lower.starts_with("file://") {
        return false;
    }

    if is_lumen_url(target) {
        return trusted_internal_navigation;
    }

    true
}

/// Per-tab navigation history stack that tracks both web URLs and `lumen://` internal routes
/// so Back, Forward, Reload, tab switching, and session restoration behave consistently.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TabHistory {
    entries: Vec<String>,
    index: usize,
}

impl TabHistory {
    pub fn new(initial_url: impl Into<String>) -> Self {
        Self {
            entries: vec![initial_url.into()],
            index: 0,
        }
    }

    pub fn current(&self) -> &str {
        self.entries
            .get(self.index)
            .map(String::as_str)
            .unwrap_or(HOME_PAGE_URL)
    }

    pub fn push(&mut self, url: impl Into<String>) {
        let url = url.into();
        if self.entries.get(self.index).is_some_and(|current| current == &url) {
            return;
        }
        self.entries.truncate(self.index + 1);
        self.entries.push(url);
        self.index = self.entries.len() - 1;
    }

    pub fn can_go_back(&self) -> bool {
        self.index > 0
    }

    pub fn can_go_forward(&self) -> bool {
        self.index + 1 < self.entries.len()
    }

    pub fn go_back(&mut self) -> Option<&str> {
        if !self.can_go_back() {
            return None;
        }
        self.index -= 1;
        Some(self.current())
    }

    pub fn go_forward(&mut self) -> Option<&str> {
        if !self.can_go_forward() {
            return None;
        }
        self.index += 1;
        Some(self.current())
    }

    pub fn entries(&self) -> &[String] {
        &self.entries
    }

    pub fn index(&self) -> usize {
        self.index
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_and_normalizes_all_canonical_lumen_routes() {
        let cases = [
            ("lumen://home", InternalRoute::Home, HOME_PAGE_URL),
            ("LUMEN://Home/", InternalRoute::Home, HOME_PAGE_URL),
            ("lumen://settings", InternalRoute::Settings, SETTINGS_PAGE_URL),
            ("LUMEN://SETTINGS///", InternalRoute::Settings, SETTINGS_PAGE_URL),
            ("lumen://privacy", InternalRoute::Privacy, PRIVACY_PAGE_URL),
            ("lumen://Privacy/", InternalRoute::Privacy, PRIVACY_PAGE_URL),
            ("lumen://downloads", InternalRoute::Downloads, DOWNLOADS_PAGE_URL),
            ("lumen://history", InternalRoute::History, HISTORY_PAGE_URL),
            ("lumen://bookmarks", InternalRoute::Bookmarks, BOOKMARKS_PAGE_URL),
            ("lumen://about", InternalRoute::About, ABOUT_PAGE_URL),
            ("  Lumen://About/  ", InternalRoute::About, ABOUT_PAGE_URL),
        ];
        for (input, expected_route, expected_url) in cases {
            let parsed = InternalRoute::parse(input).expect("should parse lumen route");
            assert_eq!(parsed, expected_route);
            assert_eq!(parsed.canonical_url(), expected_url);
            assert!(parsed.is_known());
        }
    }

    #[test]
    fn unknown_lumen_routes_resolve_to_safe_not_found_route() {
        for (input, expected) in [
            ("lumen://unknown", "lumen://unknown"),
            ("LUMEN://Unknown/", "lumen://unknown"),
            ("lumen://settings/extra", "lumen://settings/extra"),
            ("lumen://foo/bar/", "lumen://foo/bar"),
            ("lumen://", "lumen://"),
        ] {
            let parsed = InternalRoute::parse(input).expect("unknown lumen route must not be None");
            assert!(!parsed.is_known());
            assert_eq!(parsed.panel_key(), Some("not-found"));
            assert_eq!(parsed.title(), "Page not found");
            assert_eq!(parsed.canonical_url(), expected);
        }
    }

    #[test]
    fn non_lumen_urls_return_none() {
        for input in [
            "https://example.com",
            "http://localhost:3000",
            "file:///tmp/a.html",
            "javascript:alert(1)",
            "lumen-shell://index.html",
            "lumen settings",
        ] {
            assert!(InternalRoute::parse(input).is_none());
        }
    }

    #[test]
    fn enforces_navigation_isolation_for_internal_routes() {
        assert!(!can_page_navigate_to("https://example.com", "lumen://settings", false));
        assert!(!can_page_navigate_to("https://example.com", "lumen://privacy", false));
        assert!(!can_page_navigate_to("https://example.com", "lumen://home", false));
        assert!(!can_page_navigate_to("https://example.com", "lumen-shell://index.html", true));
        assert!(!can_page_navigate_to("file:///tmp/fixture.html", "lumen://downloads", false));
        assert!(!can_page_navigate_to("https://example.com", "file:///etc/passwd", false));

        assert!(can_page_navigate_to("https://example.com", "lumen://settings", true));
        assert!(can_page_navigate_to("https://example.com", "lumen://home", true));
        assert!(can_page_navigate_to("https://example.com", "https://docs.rs", false));
    }

    #[test]
    fn tab_history_tracks_back_forward_across_web_and_internal_routes() {
        let mut history = TabHistory::new(HOME_PAGE_URL);
        assert!(!history.can_go_back());
        assert!(!history.can_go_forward());

        history.push("https://docs.rs");
        history.push(PRIVACY_PAGE_URL);
        history.push(DOWNLOADS_PAGE_URL);
        history.push("lumen://unknown");

        assert_eq!(history.current(), "lumen://unknown");
        assert!(history.can_go_back());
        assert!(!history.can_go_forward());

        assert_eq!(history.go_back(), Some(DOWNLOADS_PAGE_URL));
        assert_eq!(history.go_back(), Some(PRIVACY_PAGE_URL));
        assert_eq!(history.go_back(), Some("https://docs.rs"));
        assert!(history.can_go_forward());

        assert_eq!(history.go_forward(), Some(PRIVACY_PAGE_URL));
        history.push(BOOKMARKS_PAGE_URL);
        assert!(!history.can_go_forward());
        assert_eq!(history.current(), BOOKMARKS_PAGE_URL);
        assert_eq!(history.go_back(), Some(PRIVACY_PAGE_URL));
    }
}
