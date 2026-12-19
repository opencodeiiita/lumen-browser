use super::*;

pub(super) fn open_settings(browser: &Rc<RefCell<Browser>>) {
    if browser.borrow().settings_host.is_none() {
        show_settings(browser);
        return;
    }
    navigate_active_tab_to_url(browser, SETTINGS_PAGE_URL.into());
}

pub(super) fn open_about(browser: &Rc<RefCell<Browser>>) {
    if browser.borrow().settings_host.is_none() {
        show_about();
        return;
    }
    navigate_active_tab_to_url(browser, ABOUT_PAGE_URL.into());
}

pub(super) fn open_page_panel(browser: &Rc<RefCell<Browser>>) {
    let page = browser.borrow().panel_page.clone();
    let target = match page.as_str() {
        "privacy" => PRIVACY_PAGE_URL,
        "downloads" => DOWNLOADS_PAGE_URL,
        "history" => HISTORY_PAGE_URL,
        "bookmarks" => BOOKMARKS_PAGE_URL,
        "about" => ABOUT_PAGE_URL,
        _ => SETTINGS_PAGE_URL,
    };
    if browser.borrow().settings_host.is_none() {
        if page == "about" {
            show_about();
        } else {
            show_settings(browser);
        }
        return;
    }
    navigate_active_tab_to_url(browser, target.into());
}

pub(super) fn sync_active_tab_surface(browser: &Rc<RefCell<Browser>>) {
    let (active_url, route, host, active_view, address) = {
        let mut app = browser.borrow_mut();
        let active_tab = app
            .active_id
            .and_then(|id| app.tabs.iter().find(|tab| tab.id == id));
        let active_url = active_tab
            .map(|tab| tab.state.url.clone())
            .unwrap_or_else(|| HOME_PAGE_URL.into());
        let route = InternalRoute::parse(&active_url);
        let is_shell = route.as_ref().is_some_and(InternalRoute::is_shell_rendered);
        if is_shell {
            app.settings_open = true;
            app.panel_page = route
                .as_ref()
                .and_then(InternalRoute::panel_key)
                .unwrap_or("not-found")
                .into();
            app.chrome_popup_open = false;
        } else {
            app.settings_open = false;
        }
        let active_view = app
            .active_id
            .and_then(|id| app.tabs.iter().find(|tab| tab.id == id))
            .and_then(|tab| tab.view.as_ref())
            .map(|view| view.webview().clone());
        (
            active_url,
            route,
            app.settings_host.clone(),
            active_view,
            app.address.clone(),
        )
    };

    address.set_text(&active_url);
    if route.as_ref().is_some_and(InternalRoute::is_shell_rendered) {
        if let Some(view) = active_view {
            view.set_visible(false);
        }
        if let Some(host) = host {
            host.show_all();
        }
        browser.borrow().status.set_text(
            route
                .as_ref()
                .map(InternalRoute::title)
                .unwrap_or("Internal page"),
        );
    } else {
        if let Some(host) = host {
            host.hide();
        }
        if let Some(view) = active_view {
            view.set_visible(true);
        }
    }
    update_loading_overlay(browser);
    notify_shell(browser);
    focus_active_page(browser);
}

pub(super) fn close_settings(browser: &Rc<RefCell<Browser>>) {
    let (active_id, can_back) = {
        let app = browser.borrow();
        if !app.settings_open {
            return;
        }
        let active_id = app.active_id;
        let can_back = active_id
            .and_then(|id| app.tabs.iter().find(|tab| tab.id == id))
            .is_some_and(|tab| tab.history.can_go_back());
        (active_id, can_back)
    };
    if let (Some(id), true) = (active_id, can_back) {
        navigate_tab_back(browser, id);
    } else {
        navigate_active_tab_to_url(browser, HOME_PAGE_URL.into());
    }
}

pub(super) fn broadcast_shell_state(
    browser: &Rc<RefCell<Browser>>,
    views: &Rc<RefCell<Vec<WebView>>>,
) {
    let payload =
        serde_json::to_string(&shell_state(&browser.borrow())).unwrap_or_else(|_| "{}".into());
    let script = format!("window.dispatchEvent(new CustomEvent('lumen-state',{{detail:{{kind:'state',state:{payload}}}}}));");
    for view in views.borrow().iter() {
        let _ = view.evaluate_script(&script);
    }
}

pub(super) fn update_loading_overlay(browser: &Rc<RefCell<Browser>>) {
    let (bar, loading, progress) = {
        let app = browser.borrow();
        let active = app.tabs.iter().find(|tab| Some(tab.id) == app.active_id);
        (
            app.loading_bar.clone(),
            active.is_some_and(|tab| tab.loading),
            active.map(|tab| tab.load_progress).unwrap_or(0.0),
        )
    };
    if let Some(bar) = bar {
        if loading {
            bar.set_fraction(progress.clamp(0.06, 0.95));
            bar.show();
        } else {
            bar.hide();
        }
    }
}

pub(super) fn mark_tab_loading(browser: &Rc<RefCell<Browser>>, id: u64) {
    let mut app = browser.borrow_mut();
    if let Some(tab) = app.tabs.iter_mut().find(|tab| tab.id == id) {
        if is_shell_internal_url(&tab.state.url) {
            return;
        }
        tab.loading = true;
        tab.load_progress = 0.06;
    }
    drop(app);
    update_loading_overlay(browser);
    notify_shell(browser);
}

pub(super) fn notify_shell(browser: &Rc<RefCell<Browser>>) {
    let views = browser.borrow().shell_views.clone();
    if let Some(views) = views {
        broadcast_shell_state(browser, &views);
    }
}
