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
    if url.starts_with("file://") {
        return "Local file";
    }
    url.strip_prefix("https://")
        .or_else(|| url.strip_prefix("http://"))
        .or_else(|| url.strip_prefix("file://"))
        .unwrap_or(url)
        .split('/')
        .next()
        .unwrap_or(url)
}

pub(super) fn render_home_page(browser: &Rc<RefCell<Browser>>) -> String {
    let (
        theme,
        accent,
        provider,
        bookmarks,
        favicons,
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
        let fav_mode = if !app.preferences.home_show_favorites
            && app.preferences.home_favorites_mode == "hover"
        {
            "off".to_string()
        } else {
            app.preferences.home_favorites_mode.clone()
        };
        let hist_mode =
            if !app.preferences.home_show_history && app.preferences.home_history_mode == "hover" {
                "off".to_string()
            } else {
                app.preferences.home_history_mode.clone()
            };
        (
            app.preferences.theme.clone(),
            app.preferences.accent.clone(),
            app.search_provider.clone(),
            app.bookmarks.clone(),
            app.tabs
                .iter()
                .filter(|tab| !tab.loading)
                .filter_map(|tab| {
                    let icon = tab.favicon_data_url.as_ref()?;
                    icon.starts_with("data:image/png;base64,")
                        .then(|| (tab.state.url.clone(), icon.clone()))
                })
                .collect::<std::collections::HashMap<_, _>>(),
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
    let engine_name = search_engine_name(&provider);
    let engine_svg = search_engine_svg(&provider);
    let theme_class = match theme.as_str() {
        "light" => "theme-light",
        "dark" => "theme-dark",
        _ => "theme-system",
    };
    let wallpaper_url = home_wallpaper_path(&wallpaper);
    let has_wallpaper = wallpaper_url.is_some();

    let (inline_favorites_html, dock_favorites_html) = if favorites_mode != "off" {
        let mut links = Vec::<(String, String)>::new();
        for bm in bookmarks.iter().take(8) {
            if bm.url.starts_with("https://")
                || bm.url.starts_with("http://")
                || bm.url.starts_with("file://")
            {
                let label = if bm.title.trim().is_empty() {
                    bm.url.clone()
                } else {
                    bm.title.clone()
                };
                links.push((label, bm.url.clone()));
            }
        }
        let has_saved = !links.is_empty();
        if !has_saved {
            links.push((engine_name.to_string(), search_home_url(&provider)));
            links.push(("GitHub".to_string(), "https://github.com/".to_string()));
            links.push(("Docs.rs".to_string(), "https://docs.rs/".to_string()));
            links.push((
                "Wikipedia".to_string(),
                "https://www.wikipedia.org/".to_string(),
            ));
        }
        let tiles = links
            .into_iter()
            .map(|(title, url)| {
                let host = display_host(&url);
                let initial = title
                    .chars()
                    .next()
                    .map(|c| c.to_ascii_uppercase().to_string())
                    .unwrap_or_else(|| "L".into());

                let icon = match favicons.get(&url) {
                    Some(data_url) => format!(
                        r#"<img src="{}" alt="" width="20" height="20" />"#,
                        escape_html(data_url)
                    ),
                    None => escape_html(&initial),
                };

                format!(
                    r#"<a class="fav-tile" href="{href}"><span class="fav-icon" aria-hidden="true">{icon}</span><span class="fav-text"><strong>{title}</strong><small>{host}</small></span></a>"#,
                    href = escape_html(&url),
                    icon = icon,
                    title = escape_html(&title),
                    host = escape_html(host),
                )
            })
            .collect::<Vec<_>>()
            .join("\n          ");
        let heading = if has_saved {
            "Favourites"
        } else {
            "Suggested sites"
        };
        let hint = if has_saved {
            ""
        } else {
            r#"<span class="section-hint">No saved favourites yet. Ctrl+D to save a site.</span>"#
        };
        if favorites_mode == "always" {
            (
                format!(
                    r#"<section class="home-section" aria-label="{heading}">
        <div class="section-head">
          <h2>{heading}</h2>
          {hint}
        </div>
        <div class="fav-grid">
          {tiles}
        </div>
      </section>"#
                ),
                String::new(),
            )
        } else {
            (
                String::new(),
                format!(
                    r#"<div class="corner-dock corner-left" aria-label="Favourites">
    <button type="button" class="dock-pill">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
      <span>Favourites</span>
    </button>
    <div class="dock-sheet">
      <div class="dock-panel">
        <div class="section-head">
          <h2>{heading}</h2>
          {hint}
        </div>
        <div class="dock-fav-grid">
          {tiles}
        </div>
      </div>
    </div>
  </div>"#
                ),
            )
        }
    } else {
        (String::new(), String::new())
    };

    let (inline_history_html, dock_history_html) = if history_mode != "off" {
        let mut seen = std::collections::HashSet::new();
        let mut items = Vec::<(String, String)>::new();
        for entry in history.iter().rev() {
            if !(entry.url.starts_with("https://")
                || entry.url.starts_with("http://")
                || entry.url.starts_with("file://"))
            {
                continue;
            }
            if !seen.insert(entry.url.clone()) {
                continue;
            }
            let title = if entry.title.trim().is_empty() {
                display_host(&entry.url).to_string()
            } else {
                entry.title.clone()
            };
            items.push((title, entry.url.clone()));
            if items.len() >= 6 {
                break;
            }
        }
        let body = if items.is_empty() {
            r#"<div class="history-empty">No recent pages yet — sites you visit will appear here.</div>"#.to_string()
        } else {
            items
                .into_iter()
                .map(|(title, url)| {
                    let host = display_host(&url);
                    format!(
                        r#"<a class="history-row" href="{href}"><span class="history-dot" aria-hidden="true"></span><span class="history-title">{title}</span><span class="history-host">{host}</span><span class="history-chevron" aria-hidden="true">›</span></a>"#,
                        href = escape_html(&url),
                        title = escape_html(&title),
                        host = escape_html(host),
                    )
                })
                .collect::<Vec<_>>()
                .join("\n          ")
        };
        if history_mode == "always" {
            (
                format!(
                    r#"<section class="home-section" aria-label="History">
        <div class="section-head">
          <h2>Recent pages</h2>
        </div>
        <div class="glass-list">
          {body}
        </div>
      </section>"#
                ),
                String::new(),
            )
        } else {
            (
                String::new(),
                format!(
                    r#"<div class="corner-dock corner-right" aria-label="History">
    <button type="button" class="dock-pill">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      <span>History</span>
    </button>
    <div class="dock-sheet">
      <div class="dock-panel dock-panel-history">
        <div class="section-head">
          <h2>Recent pages</h2>
        </div>
        <div class="glass-list">
          {body}
        </div>
      </div>
    </div>
  </div>"#
                ),
            )
        }
    } else {
        (String::new(), String::new())
    };

    let provider_json = serde_json::to_string(&provider)
        .unwrap_or_else(|_| serde_json::to_string(lumen_browser::DEFAULT_SEARCH_PROVIDER).unwrap());
    let badge_text = if is_private {
        "Lumen · Private"
    } else {
        "Lumen"
    };
    let wallpaper_style = wallpaper_url
        .as_deref()
        .map(|u| format!("background-image: url('{}');", escape_html(u)))
        .unwrap_or_default();
    let mut root_classes = format!(
        "{theme_class}{}{}",
        if has_wallpaper { " has-wallpaper" } else { "" },
        if reduce_motion { " reduce-motion" } else { "" }
    );
    if high_contrast {
        root_classes.push_str(" high-contrast");
    }
    if strong_focus {
        root_classes.push_str(" strong-focus");
    }

    format!(
        r#"<!doctype html>
<html lang="en" class="{root_classes}" style="--accent: {accent};">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Home — Lumen</title>
<style>
  :root, .theme-dark {{
    color-scheme: dark;
    --bg: #000000;
    --glass: #1c1c1e;
    --glass-hover: #2c2c2e;
    --hairline: #38383a;
    --specular: none;
    --text: #ffffff;
    --muted: #8e8e93;
    --soft: color-mix(in srgb, var(--accent) 14%, transparent);
    --ring: color-mix(in srgb, var(--accent) 52%, transparent);
    --scrim: none;
  }}
  .theme-light {{
    color-scheme: light;
    --bg: #f2f2f7;
    --glass: #ffffff;
    --glass-hover: #f8f8fa;
    --hairline: #e5e5ea;
    --specular: none;
    --text: #1c1c1e;
    --muted: #8e8e93;
    --soft: color-mix(in srgb, var(--accent) 14%, transparent);
    --ring: color-mix(in srgb, var(--accent) 55%, transparent);
    --scrim: none;
  }}
  @media (prefers-color-scheme: light) {{
    .theme-system {{
      color-scheme: light;
      --bg: #f2f2f7;
      --glass: #ffffff;
      --glass-hover: #f8f8fa;
      --hairline: #e5e5ea;
      --specular: none;
      --text: #1c1c1e;
      --muted: #8e8e93;
      --soft: color-mix(in srgb, var(--accent) 14%, transparent);
      --ring: color-mix(in srgb, var(--accent) 55%, transparent);
      --scrim: none;
    }}
  }}
  .has-wallpaper {{
    --scrim: rgba(0, 0, 0, 0.18);
  }}
  .has-wallpaper main {{
    background: var(--bg);
    border: 1px solid var(--hairline);
    border-radius: 12px;
    padding: clamp(12px, 3vw, 28px);
  }}
  * {{ box-sizing: border-box; }}
  html, body {{
    margin: 0;
    min-height: 100%;
    background: var(--bg);
    color: var(--text);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }}
  body {{
    position: relative;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: clamp(32px, 8vh, 80px) 24px 88px;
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
  main {{
    position: relative;
    z-index: 2;
    width: min(1040px, 100%);
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.85fr);
    align-content: center;
    gap: 18px;
  }}
  .hero {{
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
    grid-column: 1 / -1;
    margin-bottom: 4px;
  }}
  .eyebrow {{
    color: var(--muted);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }}
  h1 {{
    margin: 0;
    font-size: clamp(30px, 4vw, 42px);
    font-weight: 600;
    letter-spacing: -0.045em;
    line-height: 1.1;
  }}
  .search-form {{
    width: 100%;
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px;
    background: var(--glass);
    border: 1px solid var(--hairline);
    border-radius: 18px;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.08);
    transition: border-color 180ms ease, background-color 180ms ease, box-shadow 180ms ease;
  }}
  .search-form:focus-within {{
    background: var(--glass-hover);
    border-color: var(--ring);
    box-shadow: 0 0 0 4px var(--soft), 0 16px 40px rgba(0, 0, 0, 0.12);
  }}
  .engine-pill {{
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 0 8px;
    border-radius: 999px;
    background: var(--glass-hover);
    border: 1px solid var(--hairline);
    color: var(--text);
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0;
  }}
  .engine-svg {{
    display: block;
    flex: 0 0 auto;
  }}
  .search-input {{
    flex: 1;
    min-width: 0;
    min-height: 44px;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--text);
    font-size: 15px;
    font-family: inherit;
    letter-spacing: 0;
  }}
  .search-input::placeholder {{ color: var(--muted); }}
  .search-submit {{
    min-height: 44px;
    padding: 0 16px;
    border: 0;
    border-radius: 12px;
    background: var(--accent);
    color: #fff;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 150ms ease;
  }}
  .search-submit:hover {{ opacity: 0.92; }}
  .search-submit:active {{ background: color-mix(in srgb, var(--accent) 88%, black); }}
  .home-section {{
    display: flex;
    flex-direction: column;
    align-self: stretch;
    gap: 14px;
    min-width: 0;
    padding: 18px;
    background: color-mix(in srgb, var(--glass) 82%, transparent);
    border: 1px solid var(--hairline);
    border-radius: 20px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
    backdrop-filter: blur(18px);
  }}
  .section-head {{
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 0 2px 2px;
    flex-wrap: wrap;
    gap: 8px;
  }}
  .section-head h2 {{
    margin: 0;
    color: var(--text);
    font-size: 15px;
    font-weight: 650;
    letter-spacing: -0.01em;
  }}
  .section-hint {{
    color: var(--muted);
    font-size: 11px;
    opacity: 1;
  }}
  .fav-grid {{
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(185px, 100%), 1fr));
    gap: 10px;
  }}
  .fav-tile {{
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    min-height: 72px;
    padding: 12px;
    background: color-mix(in srgb, var(--glass-hover) 72%, transparent);
    border: 1px solid var(--hairline);
    border-radius: 15px;
    color: inherit;
    text-decoration: none;
    transition: background-color 160ms ease, border-color 160ms ease, transform 160ms ease;
  }}
  .fav-tile:hover {{
    background: var(--glass);
    border-color: var(--ring);
    transform: translateY(-2px);
  }}
  .fav-icon {{
    display: grid;
    place-items: center;
    flex: 0 0 32px;
    width: 32px;
    height: 32px;
    border-radius: 11px;
    background: var(--soft);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
  }}
  .fav-icon img {{
    width: 20px;
    height: 20px;
    object-fit: contain;
  }}
  .fav-text {{
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }}
  .fav-text strong {{
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }}
  .fav-text small {{
    font-size: 11px;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }}
  .glass-list {{
    background: var(--glass);
    border: 1px solid var(--hairline);
    border-radius: 15px;
    overflow: hidden;
  }}
  .history-row {{
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    color: inherit;
    text-decoration: none;
    border-top: 1px solid var(--hairline);
    transition: background-color 140ms ease;
  }}
  .history-row:first-child {{
    border-top: 0;
  }}
  .history-row:hover {{
    background: var(--glass-hover);
  }}
  .history-dot {{
    flex: 0 0 6px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    opacity: 0.78;
  }}
  .history-title {{
    flex: 1;
    min-width: 0;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }}
  .history-host {{
    flex: 0 1 auto;
    max-width: 38%;
    color: var(--muted);
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }}
  .history-chevron {{
    color: var(--muted);
    font-size: 15px;
    line-height: 1;
    opacity: 0;
    transition: opacity 140ms ease, transform 140ms ease;
  }}
  .history-row:hover .history-chevron {{
    opacity: 0.9;
    transform: none;
  }}
  .history-empty {{
    padding: 12px 16px;
    color: var(--muted);
    font-size: 13px;
    text-align: center;
  }}
  @media (max-width: 760px) {{
    main {{
      width: min(620px, 100%);
      grid-template-columns: minmax(0, 1fr);
      align-content: start;
      gap: 16px;
    }}
    .hero, .search-form {{ grid-column: 1; }}
  }}
  .corner-dock {{
    position: fixed;
    bottom: 24px;
    z-index: 5;
  }}
  .corner-left {{ left: 24px; }}
  .corner-right {{ right: 24px; }}
  .dock-pill {{
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 12px;
    background: var(--glass);
    border: 1px solid var(--hairline);
    border-radius: 17px;
    color: var(--muted);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: color 150ms ease, background-color 150ms ease, border-color 150ms ease;
  }}
  .corner-dock:hover .dock-pill,
  .corner-dock:focus-within .dock-pill {{
    color: var(--text);
    background: var(--glass-hover);
    border-color: var(--ring);
  }}
  .dock-sheet {{
    position: absolute;
    bottom: 100%;
    padding-bottom: 12px;
    opacity: 0;
    visibility: hidden;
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
  .corner-dock:focus-within .dock-sheet {{
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0);
  }}
  .dock-panel {{
    width: min(360px, calc(100vw - 40px));
    max-height: min(62vh, 420px);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
    background: var(--glass);
    border: 1px solid var(--hairline);
    border-radius: 12px;
  }}
  .dock-panel-history {{
    width: min(390px, calc(100vw - 40px));
  }}
  .dock-fav-grid {{
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }}
  .high-contrast {{
    --hairline: rgba(242, 239, 232, 0.3);
    --muted: #d0cdc5;
  }}
  :focus-visible {{
    outline: 2px solid var(--text);
    outline-offset: 3px;
  }}
  .search-form:focus-within {{
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }}
  .search-input:focus-visible {{
    outline: none;
  }}
  .history-row:focus-visible {{
    outline-offset: -3px;
  }}
  .strong-focus :focus-visible {{ outline: 2px solid var(--accent); outline-offset: 3px; }}
  .strong-focus.high-contrast :focus-visible {{ outline: 3px solid currentColor; }}
  .theme-light.high-contrast {{
    --hairline: rgba(36, 35, 31, 0.32);
    --muted: #45423b;
  }}
  @media (prefers-color-scheme: light) {{
    .theme-system.high-contrast {{
      --hairline: rgba(36, 35, 31, 0.32);
      --muted: #45423b;
    }}
  }}
  .reduce-motion *,
  .reduce-motion *::before,
  .reduce-motion *::after {{
    animation-duration: 0.01ms !important;
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }}
  @media (prefers-reduced-motion: reduce) {{
    *, *::before, *::after {{
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }}
  }}
  @media (max-width: 600px) {{
    body {{ padding: 40px 16px 64px; }}
    main {{ gap: 14px; }}
    .home-section {{ padding: 14px; border-radius: 16px; }}
    .engine-pill {{ padding: 0 4px; border: 0; }}
    .engine-pill > span {{ display: none; }}
    .search-input {{ flex: 1 1 0; min-width: 0; }}
    .search-submit {{ flex: 0 0 auto; padding: 0 12px; }}
    .dock-fav-grid {{ grid-template-columns: 1fr; }}
    .history-row {{ gap: 8px; padding: 12px; }}
    .history-host {{ max-width: 34%; }}
    .corner-left {{ left: 16px; }}
    .corner-right {{ right: 16px; }}
  }}
</style>
</head>
<body>
  {wallpaper_el}
  <div class="scrim"></div>
  <main>
    <div class="hero">
      <span class="eyebrow">{badge_text}</span>
      <h1>Where to next?</h1>
    </div>
    <form class="search-form" id="home-search" role="search">
      <span class="engine-pill">{engine_svg}<span>{engine_name}</span></span>
      <input class="search-input" id="home-query" type="text" autofocus placeholder="Search or enter address" aria-label="Search or enter address" />
      <button class="search-submit" type="submit">Go</button>
    </form>
    {inline_favorites_html}
    {inline_history_html}
  </main>
  {dock_favorites_html}
  {dock_history_html}
  <script>
    const provider = {provider_json};
    document.getElementById('home-search').addEventListener('submit', (e) => {{
      e.preventDefault();
      const raw = document.getElementById('home-query').value.trim();
      if (!raw) return;
      if (/^https?:\/\//i.test(raw)) {{
        window.location.href = raw;
        return;
      }}
      if (!/\s/.test(raw) && (raw === 'localhost' || raw.startsWith('localhost:') || raw.includes('.'))) {{
        window.location.href = 'https://' + raw;
        return;
      }}
      window.location.href = provider.replace('{{query}}', encodeURIComponent(raw).replace(/%20/g, '+'));
    }});
  </script>
</body>
</html>"#,
        root_classes = root_classes,
        accent = escape_html(&accent),
        wallpaper_el = if has_wallpaper {
            format!(r#"<div class="wallpaper" style="{wallpaper_style}"></div>"#)
        } else {
            String::new()
        },
        badge_text = escape_html(badge_text),
        engine_svg = engine_svg,
        engine_name = escape_html(engine_name),
        inline_favorites_html = inline_favorites_html,
        inline_history_html = inline_history_html,
        dock_favorites_html = dock_favorites_html,
        dock_history_html = dock_history_html,
        provider_json = provider_json,
    )
}

#[cfg(test)]
mod tests {
    use super::{display_host, escape_html, home_wallpaper_path};

    #[test]
    fn html_text_and_attribute_values_keep_existing_escaping() {
        assert_eq!(escape_html("<&\"'>"), "&lt;&amp;&quot;&#39;&gt;");
    }

    #[test]
    fn local_files_have_readable_labels() {
        assert_eq!(
            display_host("file:///workspace/fixtures/page-a.html"),
            "Local file"
        );
    }

    #[test]
    fn website_hosts_remain_readable() {
        assert_eq!(display_host("https://github.com/example"), "github.com");
        assert_eq!(display_host("http://localhost:8080/test"), "localhost:8080");
    }

    #[test]
    fn preset_wallpaper_paths_are_preserved() {
        assert_eq!(
            home_wallpaper_path("preset:nordic-mist.jpg"),
            Some("wallpapers/nordic-mist.jpg".into())
        );
        assert_eq!(home_wallpaper_path(""), None);
    }
}
