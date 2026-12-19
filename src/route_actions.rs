use super::*;

/// Opens a lumen:// route from the address bar or a navigation command.
///
/// Panel routes open the shared page panel and record the canonical URL on the
/// active tab so the address bar, tab title, history and session restoration
/// all agree. The home and not-found routes load their document into the
/// active view so Back, Forward and Reload keep working.
pub(super) fn open_lumen_route(browser: &Rc<RefCell<Browser>>, route: &str) {
    let url = format!("lumen://{route}");
    let active_id = {
        let mut app = browser.borrow_mut();
        let active_id = app.active_id;
        if let Some(id) = active_id {
            if let Some(tab) = app.tabs.iter_mut().find(|tab| tab.id == id) {
                tab.state.url = url.clone();
                tab.state.title = lumen_browser::route_title(route).to_string();
                tab.loading = false;
                tab.load_progress = 0.0;
            }
            if let Some(saved) = app.session.tabs.iter_mut().find(|tab| tab.id == id) {
                saved.url = url.clone();
                saved.title = lumen_browser::route_title(route).to_string();
            }
        }
        active_id
    };
    match lumen_browser::panel_page_for_route(route) {
        Some(page) => {
            open_route_panel(browser, page);
            // Load the route document underneath the panel so that when the
            // panel closes the view shows content matching the address bar.
            if let Some(view) = active_id.and_then(|id| native_view_for_tab(browser, id)) {
                view.load_uri(&url);
            }
            persist_session(&browser.borrow());
            notify_shell(browser);
            focus_active_page(browser);
        }
        None => {
            if browser.borrow().settings_open {
                close_settings(browser);
            }
            if let Some(view) = active_id.and_then(|id| native_view_for_tab(browser, id)) {
                view.load_uri(&url);
            }
            focus_active_page(browser);
        }
    }
}

/// Opens one of the shared page panel entries for a route. The opener is
/// routed through the shared panel host so every entry point (address bar,
/// main menu, sidebar, page tabs) records the same canonical URL on the
/// active tab.
pub(super) fn open_route_panel(browser: &Rc<RefCell<Browser>>, page: &str) {
    browser.borrow_mut().panel_page = page.to_string();
    open_page_panel(browser);
}

/// Opens the About page in the shared panel.
pub(super) fn show_about_page(browser: &Rc<RefCell<Browser>>) {
    open_route_panel(browser, "about");
}
