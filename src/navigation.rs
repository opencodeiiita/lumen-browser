use super::*;

pub(super) fn navigate_from_address(browser: &Rc<RefCell<Browser>>) {
    let (input, provider) = {
        let app = browser.borrow();
        (app.address.text().to_string(), app.search_provider.clone())
    };
    let address = match normalize_address(&input, &provider) {
        Ok(address) => address,
        Err(message) => {
            browser.borrow().status.set_text(&message);
            return;
        }
    };
    if address.starts_with("lumen://") {
        let route = address.strip_prefix("lumen://").unwrap_or_default();
        open_lumen_route(browser, route);
        return;
    }
    if address == lumen_browser::SETTINGS_PAGE_URL {
        open_settings(browser);
        return;
    }
    if !allowed_navigation(&address) {
        browser.borrow().status.set_text(if network_enabled() {
            "Navigation blocked: only HTTPS and localhost are allowed"
        } else {
            "Browsing profile disabled: use --profile for HTTPS"
        });
        return;
    }
    browser.borrow().status.set_text("Loading…");
    if browser.borrow().settings_open {
        close_settings(browser);
    }
    let active_id = browser.borrow().active_id;
    if let Some(view) = active_id.and_then(|id| native_view_for_tab(browser, id)) {
        view.load_uri(&address);
    }
    focus_active_page(browser);
}
pub(super) fn allowed_navigation(url: &str) -> bool {
    if url.starts_with("lumen://") {
        return true;
    }
    if url.starts_with("file://") {
        let candidate = PathBuf::from(url.trim_start_matches("file://"));
        let fixture_root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("fixtures");
        return std::fs::canonicalize(candidate)
            .ok()
            .zip(std::fs::canonicalize(fixture_root).ok())
            .is_some_and(|(candidate, root)| candidate.starts_with(root));
    }
    if url.starts_with("https://") {
        return std::env::var("LUMEN_PREVIEW").as_deref() == Ok("1")
            && std::env::var("LUMEN_ENABLE_NETWORK").is_ok();
    }
    (url.starts_with("http://127.0.0.1") || url.starts_with("http://localhost"))
        && std::env::var("LUMEN_PREVIEW").as_deref() == Ok("1")
        && std::env::var("LUMEN_ENABLE_NETWORK").is_ok()
}
pub(super) fn fixture_url(name: &str) -> String {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("fixtures")
        .join(name);
    format!("file://{}", path.display())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn navigation_keeps_internal_pages_and_only_fixture_files_allowed() {
        assert!(allowed_navigation(lumen_browser::HOME_PAGE_URL));
        assert!(allowed_navigation(lumen_browser::SETTINGS_PAGE_URL));
        assert!(allowed_navigation(&fixture_url("page-a.html")));
        assert!(!allowed_navigation("file:///etc/passwd"));
        assert!(!allowed_navigation("ftp://example.com/file"));
    }
    #[test]
    fn allowed_navigation_accepts_all_lumen_routes() {
        assert!(allowed_navigation(lumen_browser::HOME_PAGE_URL));
        assert!(allowed_navigation(lumen_browser::SETTINGS_PAGE_URL));
        assert!(allowed_navigation(lumen_browser::PRIVACY_PAGE_URL));
        assert!(allowed_navigation(lumen_browser::DOWNLOADS_PAGE_URL));
        assert!(allowed_navigation(lumen_browser::HISTORY_PAGE_URL));
        assert!(allowed_navigation(lumen_browser::BOOKMARKS_PAGE_URL));
        assert!(allowed_navigation(lumen_browser::ABOUT_PAGE_URL));
        assert!(allowed_navigation(lumen_browser::LUMEN_NOT_FOUND_URL));
        assert!(allowed_navigation("lumen://unknown"));
    }
}

pub(super) fn zoom_for_url(browser: &Rc<RefCell<Browser>>, url: &str) -> f64 {
    let app = browser.borrow();
    site_key(url)
        .and_then(|site| app.preferences.site_zoom.get(&site).copied())
        .unwrap_or(app.preferences.default_zoom)
}
