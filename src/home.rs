use super::*;

// Keep the embedded home document intact because its markup, CSS, and action scripts share interpolations.
fn escape_html(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for ch in value.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            _ => out.push(ch),
        }
    }
    out
}

fn search_engine_name(provider: &str) -> &'static str {
    let lower = provider.to_ascii_lowercase();
    if lower.contains("google") {
        "Google"
    } else if lower.contains("brave") {
        "Brave"
    } else if lower.contains("startpage") {
        "Startpage"
    } else if lower.contains("kagi") {
        "Kagi"
    } else if lower.contains("bing") {
        "Bing"
    } else if lower.contains("duckduckgo") {
        "DuckDuckGo"
    } else {
        "Search"
    }
}

fn search_engine_svg(provider: &str) -> &'static str {
    let lower = provider.to_ascii_lowercase();
    if lower.contains("google") {
        r##"<svg class="engine-svg" width="15" height="15" viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.62Z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.91-2.26c-.8.54-1.83.86-3.05.86-2.35 0-4.34-1.58-5.05-3.71H.95v2.33A9 9 0 0 0 9 18Z"/><path fill="#FBBC05" d="M3.95 10.71A5.41 5.41 0 0 1 3.67 9c0-.59.1-1.17.28-1.71V4.96H.95A9 9 0 0 0 0 9c0 1.45.35 2.82.95 4.04l3-2.33Z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.59C13.46.89 11.43 0 9 0A9 9 0 0 0 .95 4.96l3 2.33C4.66 5.16 6.65 3.58 9 3.58Z"/></svg>"##
    } else if lower.contains("duckduckgo") {
        r##"<svg class="engine-svg" width="15" height="15" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8.5" fill="#DE5833"/><path fill="#FFF" d="M7.2 4.3c2.1 0 3.7 1.3 3.7 3.2 0 .7-.2 1.3-.5 1.8l2.5.4c.5.1.7.7.2 1-.7.5-1.7.7-2.6.6.1 1-.3 2.1-1.1 2.7H6.6c-.8-.9-1.2-2.2-1.2-3.7V7.4c0-1.8.8-3.1 1.8-3.1Z"/><circle cx="8.4" cy="7.2" r=".8" fill="#1F2937"/></svg>"##
    } else if lower.contains("brave") {
        r##"<svg class="engine-svg" width="15" height="15" viewBox="0 0 18 18" aria-hidden="true"><path fill="#FB542B" d="M9 1 2.6 3.5l1 7.3L9 17l5.4-6.2 1-7.3L9 1Z"/><path fill="#FFF" d="M9 4.2 5.4 6l.5 4.4L9 13.8l3.1-3.4.5-4.4L9 4.2Zm0 2.2 1.7.9-.3 2.1L9 10.9 7.6 9.4l-.3-2.1L9 6.4Z"/></svg>"##
    } else if lower.contains("startpage") {
        r##"<svg class="engine-svg" width="15" height="15" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8.2" cy="8.2" r="5.3" fill="none" stroke="#6573FF" stroke-width="2.1"/><path stroke="#6573FF" stroke-width="2.1" stroke-linecap="round" d="m12.2 12.2 3.8 3.8"/><circle cx="8.2" cy="8.2" r="2.1" fill="#6573FF"/></svg>"##
    } else if lower.contains("kagi") {
        r##"<svg class="engine-svg" width="15" height="15" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="#FFB319"/><path fill="#1E293B" d="M5.5 11.8c0-2.5 1.8-4.5 3.9-4.5 1.7 0 3.1 1.2 3.1 2.9 0 1.3-.9 2.3-2.2 2.3-.9 0-1.7-.6-1.8-1.5-.1-.7.4-1.3 1-1.3.4 0 .7.2.8.6h1c-.1-.9-.9-1.5-1.9-1.5-1.2 0-2.2 1-2.2 2.4 0 1.4 1.1 2.5 2.6 2.5 1.9 0 3.4-1.5 3.4-3.6 0-2.4-2-4.2-4.6-4.2-3 0-5.1 2.4-5.1 5.9h2Z"/></svg>"##
    } else if lower.contains("bing") {
        r##"<svg class="engine-svg" width="15" height="15" viewBox="0 0 18 18" aria-hidden="true"><path fill="#008373" d="M3.6 1.8 6.4 2.8v9.8l4.4-2.5-2.1-1-1.3-3.2 6.8 2.4v3.4L6.4 16.2 3.6 14.6V1.8Z"/></svg>"##
    } else {
        r##"<svg class="engine-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>"##
    }
}

fn home_wallpaper_path(spec: &str) -> Option<String> {
    if let Some(name) = spec
        .strip_prefix("preset:")
        .and_then(safe_wallpaper_filename)
    {
        return Some(format!("wallpapers/{name}"));
    }
    if let Some(name) = spec
        .strip_prefix("custom:")
        .and_then(safe_wallpaper_filename)
    {
        return Some(format!("custom-wallpapers/{name}"));
    }
    None
}

fn display_host(url: &str) -> &str {
    url.strip_prefix("https://")
        .or_else(|| url.strip_prefix("http://"))
        .or_else(|| url.strip_prefix("file://"))
        .unwrap_or(url)
        .split('/')
        .next()
        .unwrap_or(url)
}

fn is_displayable_url(url: &str) -> bool {
    url.starts_with("https://") || url.starts_with("http://") || url.starts_with("file://")
}

fn normalize_url_key(url: &str) -> &str {
    url.trim_end_matches('/')
}

fn resolve_visibility_mode(show_flag: bool, mode: &str) -> &'static str {
    if !show_flag && mode == "hover" {
        return "off";
    }
    match mode {
        "always" => "always",
        "off" => "off",
        _ => "hover",
    }
}

fn safe_hex_accent(accent: &str) -> &str {
    let trimmed = accent.trim();
    if trimmed.len() == 7
        && trimmed.starts_with('#')
        && trimmed[1..].chars().all(|c| c.is_ascii_hexdigit())
    {
        trimmed
    } else {
        "#A65A3A"
    }
}

fn linearize_srgb(channel: u8) -> f64 {
    let c = f64::from(channel) / 255.0;
    if c <= 0.04045 {
        c / 12.92
    } else {
        ((c + 0.055) / 1.055).powf(2.4)
    }
}

fn accent_contrast_color(hex: &str) -> &'static str {
    let bytes = hex.as_bytes();
    if bytes.len() != 7 || bytes[0] != b'#' {
        return "#ffffff";
    }
    let Ok(r) = u8::from_str_radix(&hex[1..3], 16) else {
        return "#ffffff";
    };
    let Ok(g) = u8::from_str_radix(&hex[3..5], 16) else {
        return "#ffffff";
    };
    let Ok(b) = u8::from_str_radix(&hex[5..7], 16) else {
        return "#ffffff";
    };
    let luminance =
        0.2126 * linearize_srgb(r) + 0.7152 * linearize_srgb(g) + 0.0722 * linearize_srgb(b);
    if luminance > 0.179 {
        "#181714"
    } else {
        "#ffffff"
    }
}

fn title_initial(title: &str, url: &str) -> String {
    title
        .trim()
        .chars()
        .find(|c| c.is_alphanumeric())
        .or_else(|| display_host(url).chars().find(|c| c.is_alphanumeric()))
        .map(|c| c.to_uppercase().collect::<String>())
        .unwrap_or_else(|| "L".into())
}

fn format_relative_visit(visited_at: u64, now_secs: u64) -> Option<String> {
    if visited_at < 1_000_000_000 || now_secs == 0 || visited_at > now_secs {
        return None;
    }
    let elapsed = now_secs - visited_at;
    let label = if elapsed < 60 {
        "Just now".to_string()
    } else if elapsed < 3_600 {
        format!("{}m ago", elapsed / 60)
    } else if elapsed < 86_400 {
        format!("{}h ago", elapsed / 3_600)
    } else {
        let days = elapsed / 86_400;
        if days < 30 {
            format!("{days}d ago")
        } else {
            format!("{}mo ago", days / 30)
        }
    };
    Some(label)
}

#[cfg(test)]
fn build_home_search_url(raw_input: &str, search_provider: &str) -> Result<String, &'static str> {
    let raw = raw_input.trim();
    if raw.is_empty() {
        return Err("Enter a web address or search terms");
    }
    if raw == lumen_browser::HOME_PAGE_URL || raw == "lumen://home/" {
        return Ok(lumen_browser::HOME_PAGE_URL.to_string());
    }
    if raw.starts_with("https://") || raw.starts_with("http://") || raw.starts_with("file://") {
        return Ok(raw.to_string());
    }
    let lower = raw.to_ascii_lowercase();
    if raw.contains("://")
        || lower.starts_with("javascript:")
        || lower.starts_with("data:")
        || lower.starts_with("vbscript:")
    {
        return Err("That address scheme is not supported");
    }
    let looks_like_domain = !raw.chars().any(char::is_whitespace)
        && (raw == "localhost"
            || raw.starts_with("localhost:")
            || raw.parse::<std::net::IpAddr>().is_ok()
            || raw.contains('.'));
    if looks_like_domain {
        return Ok(format!("https://{raw}"));
    }
    Ok(lumen_browser::build_search_url(raw, search_provider))
}

struct HomePageModel<'a> {
    theme: &'a str,
    accent: &'a str,
    search_provider: &'a str,
    bookmarks: &'a [Bookmark],
    history: &'a [HistoryEntry],
    is_private: bool,
    wallpaper: &'a str,
    favorites_mode: &'a str,
    history_mode: &'a str,
    reduce_motion: bool,
    high_contrast: bool,
    strong_focus: bool,
    now_secs: u64,
}

fn render_link_tiles(items: &[(String, String)], tile_class: &str) -> String {
    items
        .iter()
        .map(|(title, url)| {
            let host = display_host(url);
            let initial = title_initial(title, url);
            format!(
                r#"<li class="tile-item"><a class="{tile_class}" href="{href}"><span class="tile-icon" aria-hidden="true">{initial}</span><span class="tile-text"><strong>{title}</strong><small>{host}</small></span></a></li>"#,
                tile_class = tile_class,
                href = escape_html(url),
                initial = escape_html(&initial),
                title = escape_html(title),
                host = escape_html(host),
            )
        })
        .collect::<Vec<_>>()
        .join("\n          ")
}

fn build_bookmarks_and_suggestions(
    bookmarks: &[Bookmark],
    effective_provider: &str,
    engine_name: &str,
) -> (Vec<(String, String)>, Vec<(String, String)>) {
    let mut seen_urls = std::collections::HashSet::new();
    let mut saved = Vec::new();
    for bm in bookmarks {
        if !is_displayable_url(&bm.url) {
            continue;
        }
        let key = normalize_url_key(&bm.url).to_string();
        if !seen_urls.insert(key) {
            continue;
        }
        let title = if bm.title.trim().is_empty() {
            display_host(&bm.url).to_string()
        } else {
            bm.title.trim().to_string()
        };
        saved.push((title, bm.url.clone()));
        if saved.len() >= 8 {
            break;
        }
    }

    let candidates = [
        (engine_name.to_string(), search_home_url(effective_provider)),
        ("GitHub".to_string(), "https://github.com/".to_string()),
        ("Docs.rs".to_string(), "https://docs.rs/".to_string()),
        (
            "Wikipedia".to_string(),
            "https://www.wikipedia.org/".to_string(),
        ),
        (
            "MDN Web Docs".to_string(),
            "https://developer.mozilla.org/".to_string(),
        ),
    ];
    let mut suggested = Vec::new();
    let mut seen_suggested = std::collections::HashSet::new();
    for (title, url) in candidates {
        let key = normalize_url_key(&url).to_string();
        if seen_urls.contains(&key) || !seen_suggested.insert(key) {
            continue;
        }
        suggested.push((title, url));
        if suggested.len() >= 4 {
            break;
        }
    }

    (saved, suggested)
}

fn render_favorites_markup(
    favorites_mode: &str,
    saved: &[(String, String)],
    suggested: &[(String, String)],
) -> (String, String) {
    if favorites_mode == "off" {
        return (String::new(), String::new());
    }
    let is_inline = favorites_mode == "always";
    let saved_hint = if saved.is_empty() {
        r#"<span class="section-hint">Ctrl+D to save</span>"#.to_string()
    } else {
        format!(
            r#"<span class="section-hint">{count} saved</span>"#,
            count = saved.len()
        )
    };
    let saved_body = if saved.is_empty() {
        r#"<div class="empty-card" role="status">
            <strong>No saved bookmarks yet</strong>
            <p>Press <kbd>Ctrl+D</kbd> on any page to pin it here for one-click access.</p>
          </div>"#
            .to_string()
    } else {
        let grid_class = if is_inline {
            "fav-grid"
        } else {
            "dock-fav-grid"
        };
        format!(
            r#"<ul class="{grid_class}">
          {tiles}
        </ul>"#,
            tiles = render_link_tiles(saved, "fav-tile")
        )
    };

    let suggested_block = if suggested.is_empty() {
        String::new()
    } else {
        let grid_class = if is_inline {
            "suggested-grid"
        } else {
            "dock-suggested-grid"
        };
        format!(
            r#"<div class="home-subsection" aria-label="Suggested websites">
          <div class="section-head">
            <h2>Suggested websites</h2>
            <span class="section-badge">Quick links</span>
          </div>
          <ul class="{grid_class}">
            {tiles}
          </ul>
        </div>"#,
            tiles = render_link_tiles(suggested, "suggested-tile")
        )
    };

    if is_inline {
        (
            format!(
                r#"<section class="home-section home-bookmarks" aria-labelledby="saved-bookmarks-heading">
        <div class="home-subsection">
          <div class="section-head">
            <h2 id="saved-bookmarks-heading">Saved bookmarks</h2>
            {saved_hint}
          </div>
          {saved_body}
        </div>
        {suggested_block}
      </section>"#
            ),
            String::new(),
        )
    } else {
        let badge = if saved.is_empty() {
            String::new()
        } else {
            format!(r#"<span class="dock-count">{}</span>"#, saved.len())
        };
        (
            String::new(),
            format!(
                r#"<div class="corner-dock corner-left" data-dock="bookmarks">
    <div class="dock-sheet" id="dock-bookmarks-panel" role="region" aria-label="Saved bookmarks and suggested websites">
      <div class="dock-panel">
        <div class="home-subsection">
          <div class="section-head">
            <h2>Saved bookmarks</h2>
            {saved_hint}
          </div>
          {saved_body}
        </div>
        {suggested_block}
      </div>
    </div>
    <button type="button" class="dock-pill" aria-expanded="false" aria-controls="dock-bookmarks-panel">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
      <span>Bookmarks</span>
      {badge}
    </button>
  </div>"#
            ),
        )
    }
}

fn render_history_markup(
    history_mode: &str,
    history: &[HistoryEntry],
    is_private: bool,
    now_secs: u64,
) -> (String, String) {
    if history_mode == "off" {
        return (String::new(), String::new());
    }
    let mut seen = std::collections::HashSet::new();
    let mut items = Vec::<(String, String, Option<String>)>::new();
    if !is_private {
        for entry in history.iter().rev() {
            if !is_displayable_url(&entry.url) {
                continue;
            }
            if !seen.insert(entry.url.clone()) {
                continue;
            }
            let title = if entry.title.trim().is_empty() {
                display_host(&entry.url).to_string()
            } else {
                entry.title.trim().to_string()
            };
            let time_label = format_relative_visit(entry.visited_at, now_secs);
            items.push((title, entry.url.clone(), time_label));
            if items.len() >= 6 {
                break;
            }
        }
    }

    let body = if items.is_empty() {
        let (heading, detail) = if is_private {
            (
                "Private session active",
                "Pages you visit in this private window stay isolated from your saved profile.",
            )
        } else {
            (
                "No recent history yet",
                "Pages you visit will appear here so you can jump back in quickly.",
            )
        };
        format!(
            r#"<div class="empty-card empty-card--inset" role="status">
            <strong>{heading}</strong>
            <p>{detail}</p>
          </div>"#
        )
    } else {
        let rows = items
            .iter()
            .map(|(title, url, time_label)| {
                let host = display_host(url);
                let initial = title_initial(title, url);
                let time_html = time_label
                    .as_deref()
                    .map(|label| {
                        format!(
                            r#"<span class="history-time">{label}</span>"#,
                            label = escape_html(label)
                        )
                    })
                    .unwrap_or_default();
                format!(
                    r#"<li class="history-item"><a class="history-row" href="{href}"><span class="history-badge" aria-hidden="true">{initial}</span><span class="history-content"><span class="history-title">{title}</span><span class="history-meta"><span class="history-host">{host}</span>{time_html}</span></span><span class="history-chevron" aria-hidden="true">›</span></a></li>"#,
                    href = escape_html(url),
                    initial = escape_html(&initial),
                    title = escape_html(title),
                    host = escape_html(host),
                    time_html = time_html,
                )
            })
            .collect::<Vec<_>>()
            .join("\n          ");
        format!(
            r#"<div class="glass-list">
          <ul class="history-list">
            {rows}
          </ul>
        </div>"#
        )
    };

    let hint = if is_private {
        r#"<span class="section-badge section-badge--private">Private</span>"#.to_string()
    } else if items.is_empty() {
        String::new()
    } else {
        format!(
            r#"<span class="section-hint">{} recent</span>"#,
            items.len()
        )
    };

    if history_mode == "always" {
        (
            format!(
                r#"<section class="home-section home-history" aria-labelledby="recent-history-heading">
        <div class="section-head">
          <h2 id="recent-history-heading">Recent history</h2>
          {hint}
        </div>
        {body}
      </section>"#
            ),
            String::new(),
        )
    } else {
        let count_badge = if items.is_empty() {
            String::new()
        } else {
            format!(r#"<span class="dock-count">{}</span>"#, items.len())
        };
        (
            String::new(),
            format!(
                r#"<div class="corner-dock corner-right" data-dock="history">
    <div class="dock-sheet" id="dock-history-panel" role="region" aria-label="Recent history">
      <div class="dock-panel dock-panel-history">
        <div class="section-head">
          <h2>Recent history</h2>
          {hint}
        </div>
        {body}
      </div>
    </div>
    <button type="button" class="dock-pill" aria-expanded="false" aria-controls="dock-history-panel">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      <span>History</span>
      {count_badge}
    </button>
  </div>"#
            ),
        )
    }
}

fn render_home_document(model: &HomePageModel<'_>) -> String {
    let effective_provider = lumen_browser::effective_search_provider(model.search_provider);
    let engine_name = search_engine_name(effective_provider);
    let engine_svg = search_engine_svg(effective_provider);
    let theme_class = match model.theme {
        "light" => "theme-light",
        "dark" => "theme-dark",
        _ => "theme-system",
    };
    let wallpaper_url = home_wallpaper_path(model.wallpaper);
    let has_wallpaper = wallpaper_url.is_some();
    let safe_accent = safe_hex_accent(model.accent);
    let accent_ink = accent_contrast_color(safe_accent);

    let (saved_bookmarks, suggested_sites) =
        build_bookmarks_and_suggestions(model.bookmarks, effective_provider, engine_name);
    let (inline_favorites_html, dock_favorites_html) =
        render_favorites_markup(model.favorites_mode, &saved_bookmarks, &suggested_sites);
    let (inline_history_html, dock_history_html) = render_history_markup(
        model.history_mode,
        model.history,
        model.is_private,
        model.now_secs,
    );
    let has_docks = !dock_favorites_html.is_empty() || !dock_history_html.is_empty();
    let dock_region_html = if has_docks {
        format!(
            r#"<aside class="dock-region" aria-label="Quick access">{dock_favorites_html}{dock_history_html}</aside>"#
        )
    } else {
        String::new()
    };

    let provider_json = serde_json::to_string(effective_provider)
        .unwrap_or_else(|_| serde_json::to_string(lumen_browser::DEFAULT_SEARCH_PROVIDER).unwrap());
    let default_provider_json = serde_json::to_string(lumen_browser::DEFAULT_SEARCH_PROVIDER)
        .unwrap_or_else(|_| "\"https://duckduckgo.com/?q={query}\"".to_string());
    let badge_text = if model.is_private {
        "Lumen · Private"
    } else {
        "Lumen"
    };
    let badge_icon = if model.is_private {
        r##"<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>"##
    } else {
        r##"<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m14.5 9.5-5 2 2 5 3-7Z"/></svg>"##
    };
    let placeholder_text = format!("Search with {engine_name} or enter address");
    let wallpaper_style = wallpaper_url
        .as_deref()
        .map(|u| format!("background-image: url('{}');", escape_html(u)))
        .unwrap_or_default();

    let mut root_classes = format!(
        "{theme_class}{}{}{}{}",
        if has_wallpaper { " has-wallpaper" } else { "" },
        if model.reduce_motion {
            " reduce-motion"
        } else {
            ""
        },
        if model.high_contrast {
            " high-contrast"
        } else {
            ""
        },
        if model.strong_focus {
            " strong-focus"
        } else {
            ""
        }
    );
    if model.is_private {
        root_classes.push_str(" is-private");
    }

    format!(
        r#"<!doctype html>
<html lang="en" class="{root_classes}" style="--accent: {accent}; --accent-ink: {accent_ink};">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Home — Lumen</title>
<style>
  :root, .theme-dark {{
    color-scheme: dark;
    --bg: #121210;
    --surface: #1c1c18;
    --surface-hover: #25241e;
    --surface-subtle: rgba(255, 255, 255, 0.05);
    --hairline: rgba(242, 239, 232, 0.1);
    --hairline-strong: rgba(242, 239, 232, 0.18);
    --text: #f1efe9;
    --muted: #b2afa7;
    --canvas-text: #f1efe9;
    --canvas-muted: #b2afa7;
    --canvas-shadow: none;
    --soft: color-mix(in srgb, var(--accent) 16%, transparent);
    --ring: color-mix(in srgb, var(--accent) 56%, transparent);
    --focus-ring: color-mix(in srgb, var(--accent) 82%, white 18%);
    --scrim: none;
    --elev-search: 0 10px 30px rgba(0, 0, 0, 0.28);
    --elev-dock: 0 18px 44px rgba(0, 0, 0, 0.36);
    --danger-text: #fca5a5;
  }}
  .theme-light {{
    color-scheme: light;
    --bg: #f3f1eb;
    --surface: #fffefa;
    --surface-hover: #f7f5ef;
    --surface-subtle: rgba(38, 34, 27, 0.045);
    --hairline: rgba(45, 40, 32, 0.11);
    --hairline-strong: rgba(45, 40, 32, 0.2);
    --text: #24231f;
    --muted: #625f57;
    --canvas-text: #24231f;
    --canvas-muted: #625f57;
    --canvas-shadow: none;
    --soft: color-mix(in srgb, var(--accent) 15%, transparent);
    --ring: color-mix(in srgb, var(--accent) 58%, transparent);
    --focus-ring: color-mix(in srgb, var(--accent) 84%, black 16%);
    --scrim: none;
    --elev-search: 0 8px 26px rgba(36, 35, 31, 0.08);
    --elev-dock: 0 16px 38px rgba(36, 35, 31, 0.14);
    --danger-text: #b91c1c;
  }}
  @media (prefers-color-scheme: light) {{
    .theme-system {{
      color-scheme: light;
      --bg: #f3f1eb;
      --surface: #fffefa;
      --surface-hover: #f7f5ef;
      --surface-subtle: rgba(38, 34, 27, 0.045);
      --hairline: rgba(45, 40, 32, 0.11);
      --hairline-strong: rgba(45, 40, 32, 0.2);
      --text: #24231f;
      --muted: #625f57;
      --canvas-text: #24231f;
      --canvas-muted: #625f57;
      --canvas-shadow: none;
      --soft: color-mix(in srgb, var(--accent) 15%, transparent);
      --ring: color-mix(in srgb, var(--accent) 58%, transparent);
      --focus-ring: color-mix(in srgb, var(--accent) 84%, black 16%);
      --scrim: none;
      --elev-search: 0 8px 26px rgba(36, 35, 31, 0.08);
      --elev-dock: 0 16px 38px rgba(36, 35, 31, 0.14);
      --danger-text: #b91c1c;
    }}
  }}
  @media (prefers-color-scheme: dark) {{
    .theme-system {{
      color-scheme: dark;
      --bg: #121210;
      --surface: #1c1c18;
      --surface-hover: #25241e;
      --surface-subtle: rgba(255, 255, 255, 0.05);
      --hairline: rgba(242, 239, 232, 0.1);
      --hairline-strong: rgba(242, 239, 232, 0.18);
      --text: #f1efe9;
      --muted: #b2afa7;
      --canvas-text: #f1efe9;
      --canvas-muted: #b2afa7;
      --canvas-shadow: none;
      --soft: color-mix(in srgb, var(--accent) 16%, transparent);
      --ring: color-mix(in srgb, var(--accent) 56%, transparent);
      --focus-ring: color-mix(in srgb, var(--accent) 82%, white 18%);
      --scrim: none;
      --elev-search: 0 10px 30px rgba(0, 0, 0, 0.28);
      --elev-dock: 0 18px 44px rgba(0, 0, 0, 0.36);
      --danger-text: #fca5a5;
    }}
  }}
  .has-wallpaper {{
    --surface: rgba(20, 20, 17, 0.84);
    --surface-hover: rgba(31, 30, 26, 0.92);
    --surface-subtle: rgba(255, 255, 255, 0.08);
    --hairline: rgba(242, 239, 232, 0.2);
    --hairline-strong: rgba(242, 239, 232, 0.32);
    --text: #f3f1eb;
    --muted: #cac6bd;
    --canvas-text: #f7f5f0;
    --canvas-muted: rgba(247, 245, 240, 0.86);
    --canvas-shadow: 0 2px 16px rgba(0, 0, 0, 0.48);
    --scrim: radial-gradient(circle at 50% 34%, rgba(8, 10, 14, 0.34) 0%, rgba(8, 10, 14, 0.54) 64%, rgba(8, 10, 14, 0.76) 100%), linear-gradient(180deg, rgba(8, 10, 14, 0.38) 0%, rgba(8, 10, 14, 0.46) 48%, rgba(8, 10, 14, 0.72) 100%);
    --elev-search: 0 14px 40px rgba(0, 0, 0, 0.36);
    --elev-dock: 0 20px 48px rgba(0, 0, 0, 0.44);
  }}
  .theme-light.has-wallpaper {{
    --surface: rgba(252, 250, 245, 0.88);
    --surface-hover: rgba(255, 254, 250, 0.96);
    --surface-subtle: rgba(36, 35, 31, 0.06);
    --hairline: rgba(36, 35, 31, 0.16);
    --hairline-strong: rgba(36, 35, 31, 0.28);
    --text: #22211d;
    --muted: #56534b;
    --canvas-text: #f7f5f0;
    --canvas-muted: rgba(247, 245, 240, 0.88);
    --canvas-shadow: 0 2px 16px rgba(0, 0, 0, 0.48);
  }}
  @media (prefers-color-scheme: light) {{
    .theme-system.has-wallpaper {{
      --surface: rgba(252, 250, 245, 0.88);
      --surface-hover: rgba(255, 254, 250, 0.96);
      --surface-subtle: rgba(36, 35, 31, 0.06);
      --hairline: rgba(36, 35, 31, 0.16);
      --hairline-strong: rgba(36, 35, 31, 0.28);
      --text: #22211d;
      --muted: #56534b;
      --canvas-text: #f7f5f0;
      --canvas-muted: rgba(247, 245, 240, 0.88);
      --canvas-shadow: 0 2px 16px rgba(0, 0, 0, 0.48);
    }}
  }}
  .high-contrast {{
    --hairline: rgba(242, 239, 232, 0.34);
    --hairline-strong: rgba(242, 239, 232, 0.52);
    --muted: #dcd9d0;
    --canvas-muted: #ebe8e0;
  }}
  .theme-light.high-contrast {{
    --hairline: rgba(36, 35, 31, 0.34);
    --hairline-strong: rgba(36, 35, 31, 0.56);
    --muted: #3d3a33;
    --canvas-muted: #3d3a33;
  }}
  @media (prefers-color-scheme: light) {{
    .theme-system.high-contrast {{
      --hairline: rgba(36, 35, 31, 0.34);
      --hairline-strong: rgba(36, 35, 31, 0.56);
      --muted: #3d3a33;
      --canvas-muted: #3d3a33;
    }}
  }}
  .has-wallpaper.high-contrast {{
    --surface: rgba(18, 18, 15, 0.95);
    --surface-hover: rgba(28, 27, 23, 0.99);
    --canvas-muted: #f7f5f0;
    --scrim: linear-gradient(180deg, rgba(6, 8, 12, 0.58) 0%, rgba(6, 8, 12, 0.68) 55%, rgba(6, 8, 12, 0.86) 100%);
  }}
  .theme-light.has-wallpaper.high-contrast {{
    --surface: rgba(255, 254, 250, 0.96);
    --surface-hover: #ffffff;
    --muted: #3d3a33;
    --canvas-muted: #f7f5f0;
  }}
  @media (prefers-color-scheme: light) {{
    .theme-system.has-wallpaper.high-contrast {{
      --surface: rgba(255, 254, 250, 0.96);
      --surface-hover: #ffffff;
      --muted: #3d3a33;
      --canvas-muted: #f7f5f0;
    }}
  }}
  * {{ box-sizing: border-box; }}
  .sr-only {{
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }}
  html, body {{
    margin: 0;
    max-width: 100%;
    min-height: 100%;
    overflow-x: clip;
    background: var(--bg);
    color: var(--text);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }}
  body {{
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: clamp(32px, 6vh, 64px) 24px 92px;
  }}
  .wallpaper {{
    position: fixed;
    inset: 0;
    z-index: 0;
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
  }}
  .scrim {{
    position: fixed;
    inset: 0;
    z-index: 1;
    background: var(--scrim);
    pointer-events: none;
  }}
  .home-shell {{
    position: relative;
    z-index: 2;
    width: min(720px, 100%);
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }}
  .hero {{
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
    color: var(--canvas-text);
    text-shadow: var(--canvas-shadow);
  }}
  .eyebrow {{
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--surface);
    border: 1px solid var(--hairline);
    color: var(--muted);
    font-size: 12px;
    font-weight: 500;
    line-height: 1.2;
    text-shadow: none;
  }}
  .is-private .eyebrow {{
    border-color: color-mix(in srgb, #f59e0b 45%, var(--hairline));
    color: var(--text);
  }}
  .has-wallpaper .search-form,
  .has-wallpaper .fav-tile,
  .has-wallpaper .suggested-tile,
  .has-wallpaper .glass-list,
  .has-wallpaper .empty-card,
  .has-wallpaper .dock-pill,
  .has-wallpaper .dock-panel,
  .has-wallpaper .eyebrow {{
    backdrop-filter: blur(18px) saturate(1.15);
    -webkit-backdrop-filter: blur(18px) saturate(1.15);
  }}
  h1 {{
    margin: 2px 0 0;
    font-size: clamp(26px, 3.8vw, 36px);
    font-weight: 500;
    letter-spacing: -0.025em;
    line-height: 1.12;
    color: var(--canvas-text);
  }}
  .search-block {{
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
  }}
  .search-form {{
    width: 100%;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px;
    background: var(--surface);
    border: 1px solid var(--hairline);
    border-radius: 14px;
    box-shadow: var(--elev-search);
    transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
  }}
  .search-form:focus-within {{
    background: var(--surface-hover);
    border-color: var(--ring);
    box-shadow: 0 0 0 3px var(--soft), var(--elev-search);
  }}
  .engine-pill {{
    flex: 0 0 auto;
    height: 34px;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 0 10px;
    border-radius: 9px;
    background: var(--surface-subtle);
    border: 1px solid var(--hairline);
    color: var(--text);
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }}
  .engine-svg {{
    display: block;
    flex: 0 0 auto;
  }}
  .search-input {{
    flex: 1 1 180px;
    min-width: 0;
    height: 40px;
    padding: 0 6px;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--text);
    font-size: 15px;
    font-family: inherit;
    letter-spacing: 0;
  }}
  .search-input::placeholder {{ color: var(--muted); }}
  .search-input:focus-visible {{ outline: none; }}
  .search-clear {{
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--muted);
    font-size: 16px;
    line-height: 1;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }}
  .search-clear[hidden] {{ display: none; }}
  .search-clear:hover {{
    background: var(--surface-subtle);
    color: var(--text);
  }}
  .search-submit {{
    flex: 0 0 auto;
    height: 40px;
    padding: 0 18px;
    border: 0;
    border-radius: 9px;
    background: var(--accent);
    color: var(--accent-ink);
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: opacity 140ms ease, transform 140ms ease;
  }}
  .search-submit:hover {{ opacity: 0.92; }}
  .search-submit:active {{ transform: scale(0.98); }}
  .search-meta {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 18px;
    padding: 0 4px;
    font-size: 11.5px;
    color: var(--canvas-muted);
    text-shadow: var(--canvas-shadow);
  }}
  .search-feedback {{
    margin: 0;
    color: var(--danger-text);
    font-weight: 500;
    text-shadow: none;
    background: var(--surface);
    padding: 2px 8px;
    border-radius: 6px;
    border: 1px solid var(--hairline);
  }}
  .search-feedback[hidden] {{ display: none; }}
  .search-shortcut-hint {{
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    opacity: 0.85;
  }}
  kbd {{
    display: inline-flex;
    align-items: center;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid var(--hairline-strong);
    background: var(--surface);
    color: var(--text);
    font-family: ui-monospace, "SF Mono", "Cascadia Mono", monospace;
    font-size: 10.5px;
    font-weight: 500;
    line-height: 1.3;
    text-shadow: none;
  }}
  .home-section {{
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }}
  .home-subsection {{
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }}
  .home-bookmarks .home-subsection + .home-subsection {{
    padding-top: 14px;
    border-top: 1px solid var(--hairline);
  }}
  .section-head {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 2px;
  }}
  .home-shell > .home-section > .section-head h2,
  .home-shell > .home-section > .home-subsection > .section-head h2 {{
    color: var(--canvas-muted);
    text-shadow: var(--canvas-shadow);
  }}
  .home-shell > .home-section > .section-head .section-hint,
  .home-shell > .home-section > .home-subsection > .section-head .section-hint {{
    color: var(--canvas-muted);
    text-shadow: var(--canvas-shadow);
  }}
  .section-head h2 {{
    margin: 0;
    color: var(--muted);
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.01em;
  }}
  .section-hint {{
    color: var(--muted);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }}
  .section-badge {{
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--surface);
    border: 1px solid var(--hairline);
    color: var(--muted);
    font-size: 10.5px;
    font-weight: 500;
    text-shadow: none;
  }}
  .section-badge--private {{
    border-color: color-mix(in srgb, #f59e0b 45%, var(--hairline));
    color: var(--text);
  }}
  .fav-grid,
  .suggested-grid,
  .dock-fav-grid,
  .dock-suggested-grid,
  .history-list {{
    list-style: none;
    margin: 0;
    padding: 0;
  }}
  .fav-grid {{
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(156px, 100%), 1fr));
    gap: 10px;
  }}
  .suggested-grid {{
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(156px, 100%), 1fr));
    gap: 8px;
  }}
  .tile-item {{
    min-width: 0;
  }}
  .fav-tile,
  .suggested-tile {{
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-width: 0;
    padding: 10px 12px;
    background: var(--surface);
    border: 1px solid var(--hairline);
    border-radius: 11px;
    color: var(--text);
    text-decoration: none;
    transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease;
  }}
  .suggested-tile {{
    padding: 9px 11px;
    border-style: dashed;
    border-color: var(--hairline);
  }}
  .fav-tile:hover,
  .suggested-tile:hover {{
    background: var(--surface-hover);
    border-color: var(--ring);
    border-style: solid;
    transform: translateY(-1px);
  }}
  .tile-icon {{
    display: grid;
    place-items: center;
    flex: 0 0 30px;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: var(--soft);
    color: var(--accent);
    font-size: 12.5px;
    font-weight: 600;
  }}
  .suggested-tile .tile-icon {{
    background: var(--surface-subtle);
    color: var(--muted);
  }}
  .tile-text {{
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }}
  .tile-text strong {{
    font-size: 13px;
    font-weight: 500;
    line-height: 1.25;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }}
  .tile-text small {{
    font-size: 11px;
    color: var(--muted);
    line-height: 1.25;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }}
  .empty-card {{
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    background: var(--surface);
    border: 1px dashed var(--hairline-strong);
    border-radius: 12px;
    color: var(--text);
  }}
  .empty-card--inset {{
    background: var(--surface);
    border-style: solid;
    border-color: var(--hairline);
  }}
  .empty-card strong {{
    font-size: 13px;
    font-weight: 500;
  }}
  .empty-card p {{
    margin: 0;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.45;
  }}
  .glass-list {{
    background: var(--surface);
    border: 1px solid var(--hairline);
    border-radius: 12px;
    overflow: hidden;
  }}
  .history-item + .history-item {{
    border-top: 1px solid var(--hairline);
  }}
  .history-row {{
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    padding: 11px 14px;
    color: var(--text);
    text-decoration: none;
    transition: background-color 140ms ease;
  }}
  .history-row:hover {{
    background: var(--surface-hover);
  }}
  .history-badge {{
    display: grid;
    place-items: center;
    flex: 0 0 26px;
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: var(--soft);
    color: var(--accent);
    font-size: 11.5px;
    font-weight: 600;
  }}
  .history-content {{
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }}
  .history-title {{
    flex: 1 1 auto;
    min-width: 0;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.35;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }}
  .history-meta {{
    flex: 0 1 auto;
    min-width: 0;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--muted);
    font-size: 11.5px;
    line-height: 1.35;
  }}
  .history-host {{
    max-width: 190px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }}
  .history-time {{
    flex: 0 0 auto;
    font-variant-numeric: tabular-nums;
    opacity: 0.85;
  }}
  .history-chevron {{
    flex: 0 0 auto;
    color: var(--muted);
    font-size: 15px;
    line-height: 1;
    opacity: 0;
    transition: opacity 140ms ease, transform 140ms ease;
  }}
  .history-row:hover .history-chevron,
  .history-row:focus-visible .history-chevron {{
    opacity: 0.9;
    transform: translateX(2px);
  }}
  .corner-dock {{
    position: fixed;
    bottom: 20px;
    z-index: 5;
  }}
  .corner-left {{ left: 20px; }}
  .corner-right {{ right: 20px; }}
  .dock-pill {{
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 36px;
    padding: 0 13px;
    background: var(--surface);
    border: 1px solid var(--hairline);
    border-radius: 999px;
    color: var(--muted);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    box-shadow: var(--elev-search);
    transition: color 150ms ease, background-color 150ms ease, border-color 150ms ease;
  }}
  .dock-count {{
    display: inline-grid;
    place-items: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    background: var(--surface-subtle);
    color: var(--text);
    font-size: 10.5px;
    font-variant-numeric: tabular-nums;
  }}
  .corner-dock:hover .dock-pill,
  .corner-dock:focus-within .dock-pill,
  .corner-dock.is-open .dock-pill {{
    color: var(--text);
    background: var(--surface-hover);
    border-color: var(--ring);
  }}
  .dock-sheet {{
    position: absolute;
    bottom: 100%;
    padding-bottom: 10px;
    opacity: 0;
    pointer-events: none;
    transform: translateY(4px);
    transition: opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }}
  .corner-left .dock-sheet {{
    left: 0;
    transform-origin: bottom left;
  }}
  .corner-right .dock-sheet {{
    right: 0;
    transform-origin: bottom right;
  }}
  .corner-dock:hover .dock-sheet,
  .corner-dock:focus-within .dock-sheet,
  .corner-dock.is-open .dock-sheet {{
    opacity: 1;
    pointer-events: auto;
    transform: translateY(0);
  }}
  .dock-panel {{
    width: min(372px, calc(100vw - 32px));
    max-height: min(64vh, 460px);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px;
    background: var(--surface);
    border: 1px solid var(--hairline);
    border-radius: 14px;
    box-shadow: var(--elev-dock);
  }}
  .dock-panel-history {{
    width: min(400px, calc(100vw - 32px));
  }}
  .dock-panel .home-subsection + .home-subsection {{
    padding-top: 12px;
    border-top: 1px solid var(--hairline);
  }}
  .dock-fav-grid,
  .dock-suggested-grid {{
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }}
  :focus-visible {{
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }}
  .strong-focus :focus-visible {{
    outline: 3px solid var(--focus-ring);
    outline-offset: 3px;
  }}
  .strong-focus.high-contrast :focus-visible {{
    outline: 3px solid currentColor;
    outline-offset: 3px;
  }}
  .reduce-motion *,
  .reduce-motion *::before,
  .reduce-motion *::after {{
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }}
  .reduce-motion .fav-tile:hover,
  .reduce-motion .suggested-tile:hover,
  .reduce-motion .history-row:hover .history-chevron,
  .reduce-motion .search-submit:active,
  .reduce-motion .dock-sheet {{
    transform: none !important;
  }}
  @media (prefers-reduced-motion: reduce) {{
    *,
    *::before,
    *::after {{
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      scroll-behavior: auto !important;
      transition-duration: 0.01ms !important;
    }}
    .fav-tile:hover,
    .suggested-tile:hover,
    .history-row:hover .history-chevron,
    .search-submit:active,
    .dock-sheet {{
      transform: none !important;
    }}
  }}
  @media (max-width: 600px) {{
    body {{ padding: 28px 16px 88px; }}
    .home-shell {{ gap: 20px; }}
    .search-form {{ flex-wrap: wrap; padding: 8px; }}
    .search-input {{ order: 1; flex: 1 1 100%; width: 100%; }}
    .engine-pill {{ order: 2; height: 34px; }}
    .search-clear {{ order: 3; }}
    .search-submit {{ order: 4; margin-left: auto; height: 36px; }}
    .search-shortcut-hint {{ display: none; }}
    .corner-dock {{ bottom: 16px; }}
    .corner-left {{ left: 16px; }}
    .corner-right {{ right: 16px; }}
    .history-content {{
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
    }}
    .history-host {{ max-width: 100%; }}
  }}
  @media (max-width: 420px) {{
    .dock-fav-grid,
    .dock-suggested-grid {{
      grid-template-columns: minmax(0, 1fr);
    }}
  }}
</style>
</head>
<body>
  {wallpaper_el}
  <div class="scrim" aria-hidden="true"></div>
  <main class="home-shell" aria-labelledby="home-title">
    <header class="hero">
      <span class="eyebrow">{badge_icon}<span>{badge_text}</span></span>
      <h1 id="home-title">Where to next?</h1>
    </header>
    <div class="search-block">
      <form class="search-form" id="home-search" role="search" aria-label="Search or enter web address">
        <span class="engine-pill" title="Default search engine: {engine_name}">{engine_svg}<span>{engine_name}</span></span>
        <label class="sr-only" for="home-query">Search with {engine_name} or enter web address</label>
        <input class="search-input" id="home-query" type="search" autocomplete="off" spellcheck="false" autofocus placeholder="{placeholder}" />
        <button class="search-clear" id="home-clear" type="button" aria-label="Clear search" hidden>&times;</button>
        <button class="search-submit" type="submit">Go</button>
      </form>
      <div class="search-meta">
        <p id="search-feedback" class="search-feedback" role="status" aria-live="polite" hidden></p>
        <span class="search-shortcut-hint">Press <kbd>/</kbd> to focus search</span>
      </div>
    </div>
    {inline_favorites_html}
    {inline_history_html}
  </main>
  {dock_region_html}
  <script>
    (() => {{
      const provider = {provider_json};
      const defaultProvider = {default_provider_json};
      const form = document.getElementById('home-search');
      const input = document.getElementById('home-query');
      const clearBtn = document.getElementById('home-clear');
      const feedback = document.getElementById('search-feedback');

      const resolveProviderTemplate = (candidate) => {{
        if (typeof candidate !== 'string') return defaultProvider;
        const trimmed = candidate.trim();
        if (
          trimmed.includes('{{query}}') &&
          !/[\s\u0000-\u001f\u007f]/.test(trimmed) &&
          /^https?:\/\/([^\s/?#]+)/i.test(trimmed)
        ) {{
          const authority = trimmed.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
          if (authority && authority !== '{{query}}') {{
            return trimmed;
          }}
        }}
        return defaultProvider;
      }};

      const encodeSearchQuery = (value) =>
        encodeURIComponent(value)
          .replace(/[!'()*]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase())
          .replace(/%20/g, '+');

      const showFeedback = (message) => {{
        if (!feedback) return;
        if (message) {{
          feedback.textContent = message;
          feedback.hidden = false;
        }} else {{
          feedback.textContent = '';
          feedback.hidden = true;
        }}
      }};

      const syncClear = () => {{
        if (clearBtn && input) {{
          clearBtn.hidden = input.value.length === 0;
        }}
      }};

      if (input) {{
        input.addEventListener('input', () => {{
          syncClear();
          showFeedback('');
        }});
        syncClear();
      }}

      if (clearBtn && input) {{
        clearBtn.addEventListener('click', () => {{
          input.value = '';
          syncClear();
          showFeedback('');
          input.focus();
        }});
      }}

      if (form && input) {{
        form.addEventListener('submit', (e) => {{
          e.preventDefault();
          const raw = input.value.trim();
          if (!raw) {{
            showFeedback('');
            input.focus();
            return;
          }}
          if (raw === 'lumen://home' || raw === 'lumen://home/') {{
            window.location.href = 'lumen://home';
            return;
          }}
          if (/^https?:\/\//i.test(raw) || /^file:\/\//i.test(raw)) {{
            window.location.href = raw;
            return;
          }}
          if (raw.includes('://') || /^(javascript|data|vbscript):/i.test(raw)) {{
            showFeedback('That address scheme is not supported');
            return;
          }}
          if (!/\s/.test(raw) && (raw === 'localhost' || raw.startsWith('localhost:') || raw.includes('.'))) {{
            window.location.href = 'https://' + raw;
            return;
          }}
          const template = resolveProviderTemplate(provider);
          window.location.href = template.split('{{query}}').join(encodeSearchQuery(raw));
        }});
      }}

      const docks = Array.from(document.querySelectorAll('.corner-dock'));
      const closeAllDocks = (exceptDock) => {{
        for (const dock of docks) {{
          if (dock === exceptDock) continue;
          dock.classList.remove('is-open');
          const pill = dock.querySelector('.dock-pill');
          if (pill) pill.setAttribute('aria-expanded', 'false');
        }}
      }};

      for (const dock of docks) {{
        const pill = dock.querySelector('.dock-pill');
        if (!pill) continue;
        pill.addEventListener('click', (e) => {{
          e.stopPropagation();
          const next = !dock.classList.contains('is-open');
          closeAllDocks(next ? dock : null);
          dock.classList.toggle('is-open', next);
          pill.setAttribute('aria-expanded', next ? 'true' : 'false');
        }});
        dock.addEventListener('keydown', (e) => {{
          if (e.key === 'Escape') {{
            dock.classList.remove('is-open');
            pill.setAttribute('aria-expanded', 'false');
            pill.focus();
          }}
        }});
      }}

      document.addEventListener('click', (e) => {{
        if (!e.target.closest || !e.target.closest('.corner-dock')) {{
          closeAllDocks(null);
        }}
      }});

      document.addEventListener('keydown', (e) => {{
        if (
          e.key === '/' &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          input &&
          document.activeElement !== input &&
          !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))
        ) {{
          e.preventDefault();
          input.focus();
          input.select();
        }}
      }});
    }})();
  </script>
</body>
</html>"#,
        root_classes = root_classes,
        accent = escape_html(safe_accent),
        accent_ink = accent_ink,
        wallpaper_el = if has_wallpaper {
            format!(r#"<div class="wallpaper" style="{wallpaper_style}"></div>"#)
        } else {
            String::new()
        },
        badge_icon = badge_icon,
        badge_text = escape_html(badge_text),
        engine_svg = engine_svg,
        engine_name = escape_html(engine_name),
        placeholder = escape_html(&placeholder_text),
        inline_favorites_html = inline_favorites_html,
        inline_history_html = inline_history_html,
        dock_region_html = dock_region_html,
        provider_json = provider_json,
        default_provider_json = default_provider_json,
    )
}

pub(super) fn render_home_page(browser: &Rc<RefCell<Browser>>) -> String {
    let (
        theme,
        accent,
        provider,
        bookmarks,
        history,
        is_private,
        wallpaper,
        favorites_mode,
        history_mode,
        reduce_motion,
        high_contrast,
        strong_focus,
    ) = {
        let app = browser.borrow();
        let fav_mode = resolve_visibility_mode(
            app.preferences.home_show_favorites,
            &app.preferences.home_favorites_mode,
        )
        .to_string();
        let hist_mode = resolve_visibility_mode(
            app.preferences.home_show_history,
            &app.preferences.home_history_mode,
        )
        .to_string();
        (
            app.preferences.theme.clone(),
            app.preferences.accent.clone(),
            app.search_provider.clone(),
            app.bookmarks.clone(),
            app.history.clone(),
            app.private_mode,
            app.preferences.home_wallpaper.clone(),
            fav_mode,
            hist_mode,
            app.preferences.reduce_motion,
            app.preferences.high_contrast,
            app.preferences.strong_focus,
        )
    };
    let now_secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let model = HomePageModel {
        theme: &theme,
        accent: &accent,
        search_provider: &provider,
        bookmarks: &bookmarks,
        history: &history,
        is_private,
        wallpaper: &wallpaper,
        favorites_mode: &favorites_mode,
        history_mode: &history_mode,
        reduce_motion,
        high_contrast,
        strong_focus,
        now_secs,
    };
    render_home_document(&model)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_model<'a>(
        bookmarks: &'a [Bookmark],
        history: &'a [HistoryEntry],
    ) -> HomePageModel<'a> {
        HomePageModel {
            theme: "system",
            accent: "#A65A3A",
            search_provider: lumen_browser::DEFAULT_SEARCH_PROVIDER,
            bookmarks,
            history,
            is_private: false,
            wallpaper: "",
            favorites_mode: "always",
            history_mode: "always",
            reduce_motion: false,
            high_contrast: false,
            strong_focus: false,
            now_secs: 1_700_000_600,
        }
    }

    #[test]
    fn html_text_and_attribute_values_keep_existing_escaping() {
        assert_eq!(escape_html("<&\"'>"), "&lt;&amp;&quot;&#39;&gt;");
    }

    #[test]
    fn custom_search_provider_validation_and_fallback_behavior() {
        for valid in [
            "https://kagi.com/search?q={query}",
            "http://custom-search.example/search?q={query}",
            "http://localhost:8080/search?q={query}",
        ] {
            assert_eq!(lumen_browser::effective_search_provider(valid), valid);
            let search_url = build_home_search_url("lumen browser", valid).unwrap();
            assert_eq!(search_url, valid.replace("{query}", "lumen+browser"));
            assert_eq!(
                search_url,
                lumen_browser::normalize_address("lumen browser", valid).unwrap()
            );

            let html = render_home_document(&HomePageModel {
                search_provider: valid,
                ..sample_model(&[], &[])
            });
            assert!(html.contains(&serde_json::to_string(valid).unwrap()));
        }

        for rejected in [
            "javascript:alert('{query}')",
            "data:text/html,{query}",
            "file:///search?q={query}",
            "https://example.com/search?q=",
        ] {
            assert_eq!(
                lumen_browser::effective_search_provider(rejected),
                lumen_browser::DEFAULT_SEARCH_PROVIDER
            );
            assert_eq!(
                build_home_search_url("rust ownership", rejected).unwrap(),
                "https://duckduckgo.com/?q=rust+ownership"
            );
            assert_eq!(
                lumen_browser::normalize_address("rust ownership", rejected).unwrap(),
                "https://duckduckgo.com/?q=rust+ownership"
            );

            let html = render_home_document(&HomePageModel {
                search_provider: rejected,
                ..sample_model(&[], &[])
            });
            assert!(html.contains("Search with DuckDuckGo or enter address"));
            assert!(!html.contains(rejected));
        }

        assert_eq!(
            build_home_search_url("C++ (20)! 'a*b'", "https://kagi.com/search?q={query}").unwrap(),
            lumen_browser::normalize_address(
                "C++ (20)! 'a*b'",
                "https://kagi.com/search?q={query}"
            )
            .unwrap()
        );
        assert_eq!(
            build_home_search_url("javascript:alert(1)", "https://kagi.com/search?q={query}"),
            Err("That address scheme is not supported")
        );
        assert_eq!(
            build_home_search_url("docs.rs", "https://kagi.com/search?q={query}").unwrap(),
            "https://docs.rs"
        );

        let fallback_html = render_home_document(&HomePageModel {
            search_provider: "https://example.com/search?q=",
            ..sample_model(&[], &[])
        });
        assert!(fallback_html.contains("trimmed.includes('{query}')"));
        assert!(fallback_html.contains("encodeSearchQuery"));
        assert!(fallback_html.contains("template.split('{query}').join(encodeSearchQuery(raw))"));
    }

    #[test]
    fn separates_saved_bookmarks_and_suggested_websites_and_filters_unsafe_urls() {
        let bookmarks = vec![
            Bookmark {
                title: "GitHub".into(),
                url: "https://github.com/".into(),
                added_at: 1,
            },
            Bookmark {
                title: "Unsafe <script>".into(),
                url: "javascript:alert(1)".into(),
                added_at: 2,
            },
        ];
        let model = sample_model(&bookmarks, &[]);
        let html = render_home_document(&model);
        assert!(html.contains("Saved bookmarks"));
        assert!(html.contains("1 saved"));
        assert!(html.contains("Suggested websites"));
        assert!(html.contains("Quick links"));
        assert!(!html.contains("javascript:alert(1)"));
        assert!(!html.contains("Unsafe <script>"));
        // GitHub is already saved, so it should appear once (as a saved bookmark) and not be duplicated in suggestions.
        assert_eq!(html.matches("https://github.com/").count(), 1);
        assert!(html.contains("https://docs.rs/"));

        let empty_html = render_home_document(&sample_model(&[], &[]));
        assert!(empty_html.contains("No saved bookmarks yet"));
        assert!(empty_html.contains("Suggested websites"));
    }

    #[test]
    fn renders_readable_history_empty_states_and_private_mode_isolation_copy() {
        let history = vec![
            HistoryEntry {
                title: "Older Visit".into(),
                url: "https://example.org/one".into(),
                visited_at: 1_700_000_000,
            },
            HistoryEntry {
                title: "   ".into(),
                url: "https://docs.rs/gtk".into(),
                visited_at: 1_700_000_480,
            },
            HistoryEntry {
                title: "Duplicate".into(),
                url: "https://example.org/one".into(),
                visited_at: 1_700_000_570,
            },
            HistoryEntry {
                title: "Blocked".into(),
                url: "data:text/html,hi".into(),
                visited_at: 1_700_000_590,
            },
        ];
        let html = render_home_document(&sample_model(&[], &history));
        assert!(html.contains("Recent history"));
        assert!(html.contains("2 recent"));
        assert!(html.contains("Duplicate"));
        assert!(!html.contains("Older Visit"));
        assert!(html.contains("Just now"));
        assert!(html.contains("2m ago"));
        assert!(!html.contains("data:text/html"));

        let private_empty = render_home_document(&HomePageModel {
            is_private: true,
            ..sample_model(&[], &[])
        });
        assert!(private_empty.contains("Lumen · Private"));
        assert!(private_empty.contains("Private session active"));
        assert!(private_empty.contains("isolated from your saved profile"));

        // Private mode must never render saved profile history.
        let private_with_saved_history = render_home_document(&HomePageModel {
            is_private: true,
            ..sample_model(&[], &history)
        });

        assert!(private_with_saved_history.contains("Lumen · Private"));
        assert!(private_with_saved_history.contains("Private session active"));
        assert!(!private_with_saved_history.contains("Older Visit"));
        assert!(!private_with_saved_history.contains("Duplicate"));
        assert!(!private_with_saved_history.contains("docs.rs/gtk"));
        assert!(!private_with_saved_history.contains("example.org/one"));
    }

    #[test]
    fn honors_visibility_modes_themes_wallpaper_scrim_and_reduced_motion() {
        let hover_html = render_home_document(&HomePageModel {
            favorites_mode: "hover",
            history_mode: "hover",
            theme: "light",
            accent: "#22C55E",
            wallpaper: "preset:nordic-mist.jpg",
            reduce_motion: true,
            high_contrast: true,
            strong_focus: true,
            ..sample_model(&[], &[])
        });
        assert!(hover_html
            .contains("theme-light has-wallpaper reduce-motion high-contrast strong-focus"));
        assert!(hover_html.contains("wallpapers/nordic-mist.jpg"));
        assert!(hover_html.contains("aria-controls=\"dock-bookmarks-panel\""));
        assert!(hover_html.contains("aria-controls=\"dock-history-panel\""));
        assert!(hover_html.contains("--accent-ink: #181714;"));
        assert!(hover_html.contains("@media (prefers-reduced-motion: reduce)"));
        assert!(hover_html.contains("@media (prefers-color-scheme: light)"));
        assert!(hover_html.contains("@media (prefers-color-scheme: dark)"));
        assert!(!hover_html.contains("<section class=\"home-section home-bookmarks\""));
        assert!(!hover_html.contains("<section class=\"home-section home-history\""));

        let off_html = render_home_document(&HomePageModel {
            favorites_mode: "off",
            history_mode: "off",
            theme: "dark",
            wallpaper: "preset:../secret.jpg",
            ..sample_model(&[], &[])
        });
        assert!(off_html.contains("theme-dark"));
        let root_tag = off_html
            .lines()
            .find(|line| line.starts_with("<html "))
            .expect("root html tag");
        assert!(root_tag.contains(r#"class="theme-dark""#));
        assert!(!root_tag.contains("has-wallpaper"));
        assert!(!off_html.contains(r#"<div class="wallpaper""#));
        assert!(!off_html.contains("background-image:"));
        assert!(!off_html.contains("wallpapers/"));
        assert!(!off_html.contains("custom-wallpapers/"));
        assert!(!off_html.contains("secret.jpg"));
        assert!(!off_html.contains("dock-bookmarks-panel"));
        assert!(!off_html.contains("dock-history-panel"));
        assert_eq!(resolve_visibility_mode(false, "hover"), "off");
        assert_eq!(resolve_visibility_mode(false, "always"), "always");
    }
}
