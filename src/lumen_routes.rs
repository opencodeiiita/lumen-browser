//! Pure helpers for the canonical `lumen://` routes.
//!
//! This module is self-contained (no `use super::*`) so it compiles unchanged
//! into both the library crate and the GTK-host binary.

/// The browser-owned page names that have canonical `lumen://` routes, in
/// display order. `about` and the not-found sentinel are reachable only
/// through the address bar, never through panel state.
pub const LUMEN_PAGE_NAMES: [&str; 7] = [
    "home",
    "settings",
    "privacy",
    "downloads",
    "history",
    "bookmarks",
    "about",
];

/// Returns the canonical page name for a `lumen://` address entry when it
/// names one of the internal pages.
///
/// Schemes and route names are case-insensitive and a single trailing slash
/// is ignored, mirroring URL normalization for existing routes. Unknown
/// names (including the empty path and the `not-found` sentinel) return
/// `None`; callers map those to the not-found URL instead of treating
/// the input as a search query.
pub fn lumen_route_name(input: &str) -> Option<&'static str> {
    let lower = input.to_ascii_lowercase();
    let remainder = lower.split_once("://")?.1;
    let name = remainder
        .split(|ch| ch == '/' || ch == '?')
        .next()
        .unwrap_or_default();
    LUMEN_PAGE_NAMES.iter().copied().find(|page| *page == name)
}

/// The shared page panel that a lumen:// route opens when it is entered in the
/// address bar or loaded as a tab. Routes without a panel entry (home, about,
/// and the not-found sentinel) render their document inside the active tab
/// instead.
pub fn panel_page_for_route(route: &str) -> Option<&'static str> {
    match route {
        "settings" => Some("settings"),
        "privacy" => Some("privacy"),
        "downloads" => Some("downloads"),
        "history" => Some("history"),
        "bookmarks" => Some("bookmarks"),
        "about" => Some("about"),
        _ => None,
    }
}

/// The display title a lumen:// route uses in tab titles and the address bar.
pub fn route_title(route: &str) -> &'static str {
    match route {
        "home" => "Home",
        "settings" => "Settings",
        "privacy" => "Privacy & Security",
        "downloads" => "Downloads",
        "history" => "History",
        "bookmarks" => "Bookmarks",
        "about" => "About Lumen",
        _ => "Lumen",
    }
}

/// Render the trusted static document served for a lumen:// route by the
/// browser-owned protocol handler. The document is inert: it carries no
/// bridge access and only links to other lumen:// routes, so remote pages
/// embedding the protocol in subframes can reach internal content but not
/// internal UI commands.
pub fn render_route_page(route: &str, known: bool) -> String {
    let (title, body) = if known {
        let name = route_title(route);
        let note = match route {
            "home" => "Your Lumen start page, with favorites and recent history.",
            "settings" => "Shape how Lumen looks and behaves. Websites keep their own appearance.",
            "privacy" => "Protection, permissions and the data sites leave behind.",
            "downloads" => "Files in flight and everything you have saved.",
            "history" => "Everything you have visited, grouped by day.",
            "bookmarks" => "Saved pages, organised by site.",
            "about" => "Lumen Browser information.",
            _ => "Lumen internal page.",
        };
        (
            name,
            format!(
                r#"<h1>{name}</h1>
<p class="note">{note}</p>
<p class="hint">This Lumen page opens in the browser panel. The panel is closed, so this tab shows its quiet stand-in.</p>"#
            ),
        )
    } else {
        let name = escape_html(route);
        (
            "Page not found",
            format!(
                r#"<h1>Page not found</h1>
<p class="note">lumen://{name} is a Lumen internal address, but that page does not exist.</p>
<p class="hint">Internal addresses never fall back to a search query.</p>"#
            ),
        )
    };
    let links: Vec<String> = LUMEN_PAGE_NAMES
        .iter()
        .map(|route| {
            let label = route_title(route);
            format!(
                r#"<li><a href="lumen://{route}">{label}</a></li>"#
            )
        })
        .collect();
    format!(
        r#"<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<style>
  html {{ color-scheme: light dark; }}
  body {{ margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: Canvas; color: CanvasText; font: 15px/1.5 system-ui, sans-serif; }}
  main {{ max-width: 460px; padding: 24px; }}
  h1 {{ margin: 0 0 8px; font-size: 22px; font-weight: 600; }}
  p.note {{ margin: 0 0 4px; color: CanvasText; opacity: .78; }}
  p.hint {{ margin: 0 0 16px; font-size: 13px; color: CanvasText; opacity: .55; }}
  ul {{ list-style: none; padding: 0; margin: 0 0 8px; display: flex; flex-wrap: wrap; gap: 8px; }}
  a {{ display: inline-block; padding: 6px 12px; border: 1px solid currentColor; border-radius: 999px; color: inherit; text-decoration: none; font-size: 13px; font-weight: 500; }}
  a:hover {{ background: color-mix(in srgb, currentColor 8%, transparent); }}
  a:focus-visible {{ outline: 2px solid currentColor; outline-offset: 2px; }}
</style>
</head>
<body>
<main>
{body}
<p class="hint">Go to</p>
<ul>
{links}
</ul>
</main>
</body>
</html>
"#,
        title = escape_html(title),
        body = body,
        links = links.join("\n")
    )
}

fn escape_html(value: &str) -> String {
    value
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#39;")
}

#[cfg(test)]
mod tests {
    use super::{lumen_route_name, panel_page_for_route, route_title};

    #[test]
    fn route_names_are_case_insensitive_and_slash_tolerant() {
        assert_eq!(lumen_route_name("lumen://home"), Some("home"));
        assert_eq!(lumen_route_name("lumen://home/"), Some("home"));
        assert_eq!(lumen_route_name("LUMEN://ABOUT"), Some("about"));
        assert_eq!(lumen_route_name("lumen://Settings?q=1"), Some("settings"));
        assert_eq!(lumen_route_name("lumen://"), None);
        assert_eq!(lumen_route_name("lumen://unknown"), None);
        assert_eq!(lumen_route_name("lumen://not-found"), None);
    }

    #[test]
    fn panel_routes_map_to_their_pages() {
        assert_eq!(panel_page_for_route("settings"), Some("settings"));
        assert_eq!(panel_page_for_route("privacy"), Some("privacy"));
        assert_eq!(panel_page_for_route("downloads"), Some("downloads"));
        assert_eq!(panel_page_for_route("history"), Some("history"));
        assert_eq!(panel_page_for_route("bookmarks"), Some("bookmarks"));
        assert_eq!(panel_page_for_route("about"), Some("about"));
        assert_eq!(panel_page_for_route("home"), None);
        assert_eq!(panel_page_for_route("not-found"), None);
        assert_eq!(panel_page_for_route("anything"), None);
    }

    #[test]
    fn route_titles_are_stable_display_names() {
        assert_eq!(route_title("privacy"), "Privacy & Security");
        assert_eq!(route_title("about"), "About Lumen");
        assert_eq!(route_title("mystery"), "Lumen");
    }
}