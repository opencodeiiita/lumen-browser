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
    if !allowed_navigation(&address) {
        browser.borrow().status.set_text(if network_enabled() {
            "Navigation blocked: only HTTPS and localhost are allowed"
        } else {
            "Browsing profile disabled: use --profile for HTTPS"
        });
        return;
    }
    navigate_active_tab_to_url(browser, address);
}

pub(super) fn navigate_active_tab_to_url(browser: &Rc<RefCell<Browser>>, url: String) {
    let Some(active_id) = browser.borrow().active_id else {
        return;
    };
    if let Some(route) = InternalRoute::parse(&url) {
        let canonical = route.canonical_url();
        let title = route.title().to_string();
        if route.is_shell_rendered() {
            {
                let mut app = browser.borrow_mut();
                if let Some(tab) = app.tabs.iter_mut().find(|tab| tab.id == active_id) {
                    tab.state.url = canonical.clone();
                    tab.state.title = title.clone();
                    tab.loading = false;
                    tab.load_progress = 1.0;
                    tab.history.push(canonical.clone());
                    tab.tab_button.set_label(&title);
                }
                if let Some(tab) = app.session.tabs.iter_mut().find(|tab| tab.id == active_id) {
                    tab.url = canonical.clone();
                    tab.title = title;
                }
                persist_session(&app);
            }
            sync_active_tab_surface(browser);
            return;
        }
        {
            let mut app = browser.borrow_mut();
            if let Some(tab) = app.tabs.iter_mut().find(|tab| tab.id == active_id) {
                tab.state.url = canonical.clone();
                tab.state.title = title.clone();
                tab.history.push(canonical.clone());
                tab.tab_button.set_label(&title);
            }
            if let Some(tab) = app.session.tabs.iter_mut().find(|tab| tab.id == active_id) {
                tab.url = canonical.clone();
                tab.title = title;
            }
            app.pending_trusted_internal_url = Some(canonical.clone());
            app.status.set_text("Loading…");
            persist_session(&app);
        }
        sync_active_tab_surface(browser);
        if let Some(view) = native_view_for_tab(browser, active_id) {
            view.load_uri(&canonical);
        }
        focus_active_page(browser);
        return;
    }

    {
        let mut app = browser.borrow_mut();
        if let Some(tab) = app.tabs.iter_mut().find(|tab| tab.id == active_id) {
            tab.state.url = url.clone();
            tab.history.push(url.clone());
        }
        if let Some(tab) = app.session.tabs.iter_mut().find(|tab| tab.id == active_id) {
            tab.url = url.clone();
        }
        app.status.set_text("Loading…");
        persist_session(&app);
    }
    sync_active_tab_surface(browser);
    if let Some(view) = native_view_for_tab(browser, active_id) {
        view.load_uri(&url);
    }
    focus_active_page(browser);
}

pub(super) fn navigate_tab_back(browser: &Rc<RefCell<Browser>>, id: u64) {
    let transition = {
        let mut app = browser.borrow_mut();
        let Some(tab) = app.tabs.iter_mut().find(|tab| tab.id == id) else {
            return;
        };
        let was_shell = is_shell_internal_url(tab.history.current());
        if let Some(target) = tab.history.go_back().map(str::to_string) {
            let route = InternalRoute::parse(&target);
            tab.state.url = target.clone();
            if let Some(ref parsed) = route {
                tab.state.title = parsed.title().into();
                tab.tab_button.set_label(parsed.title());
                if parsed.is_shell_rendered() {
                    tab.loading = false;
                    tab.load_progress = 1.0;
                }
            }
            let title = tab.state.title.clone();
            if let Some(saved) = app.session.tabs.iter_mut().find(|tab| tab.id == id) {
                saved.url = target.clone();
                saved.title = title;
            }
            persist_session(&app);
            Some((was_shell, target))
        } else {
            None
        }
    };

    if let Some((was_shell, target)) = transition {
        if is_shell_internal_url(&target) {
            sync_active_tab_surface(browser);
            return;
        }
        sync_active_tab_surface(browser);
        if let Some(view) = native_view_for_tab(browser, id) {
            let current_uri = view.uri().map(|uri| uri.to_string()).unwrap_or_default();
            if !was_shell && view.can_go_back() {
                if is_lumen_url(&target) {
                    browser.borrow_mut().pending_trusted_internal_url = Some(target);
                }
                view.go_back();
            } else if current_uri != target {
                if is_lumen_url(&target) {
                    browser.borrow_mut().pending_trusted_internal_url = Some(target.clone());
                }
                view.load_uri(&target);
            }
        }
        return;
    }

    if let Some(view) = native_view_for_tab(browser, id) {
        if view.can_go_back() {
            view.go_back();
        }
    }
}

pub(super) fn navigate_tab_forward(browser: &Rc<RefCell<Browser>>, id: u64) {
    let transition = {
        let mut app = browser.borrow_mut();
        let Some(tab) = app.tabs.iter_mut().find(|tab| tab.id == id) else {
            return;
        };
        let was_shell = is_shell_internal_url(tab.history.current());
        if let Some(target) = tab.history.go_forward().map(str::to_string) {
            let route = InternalRoute::parse(&target);
            tab.state.url = target.clone();
            if let Some(ref parsed) = route {
                tab.state.title = parsed.title().into();
                tab.tab_button.set_label(parsed.title());
                if parsed.is_shell_rendered() {
                    tab.loading = false;
                    tab.load_progress = 1.0;
                }
            }
            let title = tab.state.title.clone();
            if let Some(saved) = app.session.tabs.iter_mut().find(|tab| tab.id == id) {
                saved.url = target.clone();
                saved.title = title;
            }
            persist_session(&app);
            Some((was_shell, target))
        } else {
            None
        }
    };

    if let Some((was_shell, target)) = transition {
        if is_shell_internal_url(&target) {
            sync_active_tab_surface(browser);
            return;
        }
        sync_active_tab_surface(browser);
        if let Some(view) = native_view_for_tab(browser, id) {
            let current_uri = view.uri().map(|uri| uri.to_string()).unwrap_or_default();
            if !was_shell && view.can_go_forward() {
                if is_lumen_url(&target) {
                    browser.borrow_mut().pending_trusted_internal_url = Some(target);
                }
                view.go_forward();
            } else if current_uri != target {
                if is_lumen_url(&target) {
                    browser.borrow_mut().pending_trusted_internal_url = Some(target.clone());
                }
                view.load_uri(&target);
            }
        }
        return;
    }

    if let Some(view) = native_view_for_tab(browser, id) {
        if view.can_go_forward() {
            view.go_forward();
        }
    }
}

pub(super) fn reload_tab(browser: &Rc<RefCell<Browser>>, id: u64) {
    let url = browser
        .borrow()
        .tabs
        .iter()
        .find(|tab| tab.id == id)
        .map(|tab| tab.state.url.clone());
    let Some(url) = url else {
        return;
    };
    if is_shell_internal_url(&url) {
        sync_active_tab_surface(browser);
        return;
    }
    if is_lumen_url(&url) {
        browser.borrow_mut().pending_trusted_internal_url = Some(url);
    }
    mark_tab_loading(browser, id);
    if let Some(view) = native_view_for_tab(browser, id) {
        view.reload();
    }
}

pub(super) fn allowed_navigation(url: &str) -> bool {
    if is_lumen_url(url) {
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
        for route in lumen_browser::CANONICAL_INTERNAL_ROUTES {
            assert!(allowed_navigation(route));
        }
        assert!(allowed_navigation("lumen://unknown"));
        assert!(allowed_navigation(&fixture_url("page-a.html")));
        assert!(!allowed_navigation("file:///etc/passwd"));
        assert!(!allowed_navigation("ftp://example.com/file"));
    }
}

pub(super) fn zoom_for_url(browser: &Rc<RefCell<Browser>>, url: &str) -> f64 {
    let app = browser.borrow();
    site_key(url)
        .and_then(|site| app.preferences.site_zoom.get(&site).copied())
        .unwrap_or(app.preferences.default_zoom)
}
