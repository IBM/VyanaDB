use base64::Engine as _;
use leptos::prelude::*;
use serde::{Deserialize, Serialize};

// ── API types ─────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
struct QueryResult {
    success: bool,
    message: String,
    #[serde(default)]
    columns: Option<Vec<String>>,
    #[serde(default)]
    rows: Option<Vec<serde_json::Value>>,
    #[serde(default)]
    rows_affected: usize,
}

/// Typed API error so the UI can distinguish auth failures from other errors.
#[derive(Debug, Clone)]
enum ApiError {
    Unauthorized(String),
    Other(String),
}

impl ApiError {
    fn is_auth(&self) -> bool { matches!(self, ApiError::Unauthorized(_)) }
    fn message(self) -> String {
        match self { ApiError::Unauthorized(m) | ApiError::Other(m) => m }
    }
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────

fn basic_auth_header(user: &str, pass: &str) -> String {
    let encoded = base64::engine::general_purpose::STANDARD.encode(format!("{user}:{pass}"));
    format!("Basic {encoded}")
}

async fn api_execute(sql: String, user: &str, pass: &str) -> Result<QueryResult, ApiError> {
    let auth = basic_auth_header(user, pass);

    let resp = gloo_net::http::Request::post("/api/v1/execute")
        .header("Content-Type", "application/json")
        .header("Authorization", &auth)
        .body(format!(r#"{{"sql":{}}}"#, serde_json::to_string(&sql).unwrap()))
        .map_err(|e| ApiError::Other(e.to_string()))?
        .send()
        .await
        .map_err(|e| ApiError::Other(e.to_string()))?;

    if resp.status() == 401 {
        return Err(ApiError::Unauthorized("Invalid username or password".to_owned()));
    }
    resp.json::<QueryResult>().await.map_err(|e| ApiError::Other(e.to_string()))
}

async fn api_tables(user: &str, pass: &str) -> Result<Vec<String>, ApiError> {
    let auth = basic_auth_header(user, pass);

    let resp = gloo_net::http::Request::get("/api/v1/tables")
        .header("Authorization", &auth)
        .send()
        .await
        .map_err(|e| ApiError::Other(e.to_string()))?;

    if resp.status() == 401 {
        return Err(ApiError::Unauthorized("Invalid username or password".to_owned()));
    }
    resp.json::<Vec<String>>().await.map_err(|e| ApiError::Other(e.to_string()))
}

/// True if any statement in `sql` is `SET USER …`.
fn contains_set_user(sql: &str) -> bool {
    sql.split(';').any(|stmt| {
        let mut it = stmt.split_whitespace();
        matches!((it.next(), it.next()),
            (Some(a), Some(b)) if a.eq_ignore_ascii_case("SET") && b.eq_ignore_ascii_case("USER"))
    })
}

/// True if any statement in `sql` is `ALTER USER … PASSWORD …`.
fn contains_password_change(sql: &str) -> bool {
    sql.split(';').any(|stmt| {
        let upper = stmt.to_uppercase();
        let mut it = upper.split_whitespace();
        it.next() == Some("ALTER") && it.next() == Some("USER") && it.any(|t| t == "PASSWORD")
    })
}

// ── Root app ──────────────────────────────────────────────────────────────────

#[component]
pub fn App() -> impl IntoView {
    // ── shared state ─────────────────────────────────────────────────────────
    let (sql, set_sql)           = signal(String::new());
    let (result, set_result)     = signal(Option::<QueryResult>::None);
    let (error, set_error)       = signal(Option::<String>::None);
    let (tables, set_tables)     = signal(Vec::<String>::new());
    let (loading, set_loading)   = signal(false);
    let (history, set_history)   = signal(Vec::<String>::new());
    let (hist_idx, set_hist_idx) = signal::<Option<usize>>(None);

    // sidebar tab: "tables" | "history"
    let (sidebar_tab, set_sidebar_tab) = signal("tables");

    // editor panel height in px
    let (editor_height, set_editor_height) = signal(200f64);
    // dragging state: Some(start_y, start_height)
    let (drag_start, set_drag_start) = signal(Option::<(f64, f64)>::None);

    // ── login state ─────────────────────────────────────────────────────────
    let (logged_in, set_logged_in)           = signal(false);
    let (current_user, set_current_user)     = signal(String::new());
    let (session_pass, set_session_pass)     = signal(String::new());
    let (login_username, set_login_username) = signal(String::new());
    let (login_password, set_login_password) = signal(String::new());
    let (login_error, set_login_error)       = signal(Option::<String>::None);
    let (login_loading, set_login_loading)   = signal(false);

    // ── load table list on mount ──────────────────────────────────────────────
    let load_tables = move || {
        if !logged_in.get() { return; }
        let user = current_user.get();
        let pass = session_pass.get();
        leptos::task::spawn_local(async move {
            match api_tables(&user, &pass).await {
                Ok(t) => { set_tables.set(t); }
                // Only expire the session on a real 401; ignore transient errors.
                Err(e) if e.is_auth() => {
                    set_current_user.set(String::new());
                    set_session_pass.set(String::new());
                    set_logged_in.set(false);
                }
                Err(_) => {}
            }
        });
    };
    load_tables();

    // ── login handlers ────────────────────────────────────────────────────────
    let do_login = move || {
        let user = login_username.get().trim().to_string();
        if user.is_empty() {
            set_login_error.set(Some("Username is required".to_string()));
            return;
        }
        let pass = login_password.get().to_string();
        if pass.is_empty() {
            set_login_error.set(Some("Password is required".to_string()));
            return;
        }
        set_login_loading.set(true);
        set_login_error.set(None);

        leptos::task::spawn_local(async move {
            match api_tables(&user, &pass).await {
                Ok(t) => {
                    set_tables.set(t);
                    set_session_pass.set(pass);
                    set_current_user.set(user);
                    set_logged_in.set(true);
                    set_login_loading.set(false);
                }
                Err(e) => {
                    set_login_error.set(Some(e.message()));
                    set_login_loading.set(false);
                }
            }
        });
    };

    let logout = move || {
        set_logged_in.set(false);
        set_current_user.set(String::new());
        set_session_pass.set(String::new());
        set_login_username.set(String::new());
        set_login_password.set(String::new());
        set_tables.set(Vec::new());
        set_result.set(None);
        set_error.set(None);
    };

    let on_login_keydown = move |ev: web_sys::KeyboardEvent| {
        if ev.key() == "Enter" {
            do_login();
        }
    };

    // ── execute handler ───────────────────────────────────────────────────────
    let execute = move || {
        let query = sql.get().trim().to_string();
        if query.is_empty() { return; }
        // Switching users from the editor is not supported: the UI identity is the
        // login. Log out and make the user sign in again.
        if contains_set_user(&query) {
            logout();
            set_login_error.set(Some(
                "Changing user from the query editor is not allowed. Please log in as the new user.".to_string(),
            ));
            return;
        }
        let password_change = contains_password_change(&query);
        set_loading.set(true);
        set_error.set(None);
        set_result.set(None);
        set_history.update(|h| {
            if h.last().map(|l| l != &query).unwrap_or(true) {
                h.push(query.clone());
            }
        });
        set_hist_idx.set(None);
        let user = current_user.get();
        let pass = session_pass.get();
        leptos::task::spawn_local(async move {
            match api_execute(query, &user, &pass).await {
                Ok(r) if password_change && r.success => {
                    // Stored credentials are now stale; force a fresh login.
                    logout();
                    set_login_error.set(Some(
                        "Password changed. Please log in again.".to_string(),
                    ));
                }
                Ok(r)  => { set_result.set(Some(r)); load_tables(); }
                Err(e) if e.is_auth() => {
                    set_current_user.set(String::new());
                    set_session_pass.set(String::new());
                    set_logged_in.set(false);
                    set_error.set(Some(e.message()));
                }
                Err(e) => { set_error.set(Some(e.message())); }
            }
            set_loading.set(false);
        });
    };

    // ── keyboard handler ──────────────────────────────────────────────────────
    let on_keydown = move |ev: web_sys::KeyboardEvent| {
        if ev.key() == "Enter" && (ev.ctrl_key() || ev.meta_key()) {
            ev.prevent_default();
            execute();
            return;
        }
        if ev.key() == "ArrowUp" {
            ev.prevent_default();
            let h = history.get();
            if h.is_empty() { return; }
            let next = match hist_idx.get() {
                None    => h.len() - 1,
                Some(i) => i.saturating_sub(1),
            };
            set_hist_idx.set(Some(next));
            set_sql.set(h[next].clone());
        }
        if ev.key() == "ArrowDown" {
            ev.prevent_default();
            let h = history.get();
            match hist_idx.get() {
                None => {}
                Some(i) if i + 1 >= h.len() => {
                    set_hist_idx.set(None);
                    set_sql.set(String::new());
                }
                Some(i) => {
                    set_hist_idx.set(Some(i + 1));
                    set_sql.set(h[i + 1].clone());
                }
            }
        }
    };

    // ── table click → auto-fill SELECT ───────────────────────────────────────
    let on_table_click = move |name: String| {
        set_sql.set(format!("SELECT * FROM {name} LIMIT 100;"));
    };

    // ── history item click → restore into editor ──────────────────────────────
    let on_hist_click = move |entry: String| {
        set_sql.set(entry);
    };

    // ── splitter drag handlers ────────────────────────────────────────────────
    let on_divider_mousedown = move |ev: web_sys::MouseEvent| {
        ev.prevent_default();
        set_drag_start.set(Some((ev.client_y() as f64, editor_height.get())));
    };
    let on_main_mousemove = move |ev: web_sys::MouseEvent| {
        if let Some((start_y, start_h)) = drag_start.get() {
            let delta = ev.client_y() as f64 - start_y;
            let max_h = web_sys::window()
                .and_then(|w| w.inner_height().ok())
                .and_then(|v| v.as_f64())
                .unwrap_or(800.0) * 0.75;
            set_editor_height.set((start_h + delta).max(80.0).min(max_h));
        }
    };
    let on_main_mouseup    = move |_: web_sys::MouseEvent| { set_drag_start.set(None); };
    let on_main_mouseleave = move |_: web_sys::MouseEvent| { set_drag_start.set(None); };

    view! {
        {move || if !logged_in.get() {
            view! {
                <div class="login-overlay">
                    <div class="login-box">
                        <h3>"Connect to VyanaDB"</h3>
                        {move || login_error.get().map(|e| view! {
                            <div class="login-error">{e}</div>
                        })}
                        <input type="text" placeholder="Username"
                            prop:value=move || login_username.get()
                            on:input=move |ev| set_login_username.set(event_target_value(&ev)) />
                        <input type="password" placeholder="Password"
                            prop:value=move || login_password.get()
                            on:input=move |ev| set_login_password.set(event_target_value(&ev))
                            on:keydown=on_login_keydown />
                        <button disabled=move || login_loading.get() on:click=move |_| do_login()>
                            {move || if login_loading.get() { "Connecting…" } else { "Login" }}
                        </button>
                    </div>
                </div>
            }.into_any()
        } else {
            view! {
                <div class="shell">
            // ── header ────────────────────────────────────────────────────────
            <header>
                <div class="logo">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 300" fill="none">
                        <defs>
                            <linearGradient id="vyanaLeftGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#B038DF"/>
                                <stop offset="45%" stop-color="#6D28D9"/>
                                <stop offset="100%" stop-color="#2563EB"/>
                            </linearGradient>
                            <linearGradient id="vyanaRightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#00C8F5"/>
                                <stop offset="50%" stop-color="#00B4D8"/>
                                <stop offset="100%" stop-color="#00D5A0"/>
                            </linearGradient>
                            <clipPath id="vyanaLowerHalfClip">
                                <rect x="0" y="150" width="1000" height="1000"/>
                            </clipPath>
                        </defs>
                        <g id="vyana-icon">
                            <path d="M 88.40 54.42 Q 102.00 46.00 115.60 54.42 L 172.40 89.58 Q 186.00 98.00 186.00 114.00 L 186.00 186.00 Q 186.00 202.00 172.40 210.42 L 115.60 245.58 Q 102.00 254.00 88.40 245.58 L 31.60 210.42 Q 18.00 202.00 18.00 186.00 L 18.00 114.00 Q 18.00 98.00 31.60 89.58 Z" stroke="url(#vyanaLeftGrad)" stroke-width="32" stroke-linejoin="round"/>
                            <path d="M 174.40 54.42 Q 188.00 46.00 201.60 54.42 L 258.40 89.58 Q 272.00 98.00 272.00 114.00 L 272.00 186.00 Q 272.00 202.00 258.40 210.42 L 201.60 245.58 Q 188.00 254.00 174.40 245.58 L 117.60 210.42 Q 104.00 202.00 104.00 186.00 L 104.00 114.00 Q 104.00 98.00 117.60 89.58 Z" stroke="url(#vyanaRightGrad)" stroke-width="32" stroke-linejoin="round"/>
                            <path d="M 88.40 54.42 Q 102.00 46.00 115.60 54.42 L 172.40 89.58 Q 186.00 98.00 186.00 114.00 L 186.00 186.00 Q 186.00 202.00 172.40 210.42 L 115.60 245.58 Q 102.00 254.00 88.40 245.58 L 31.60 210.42 Q 18.00 202.00 18.00 186.00 L 18.00 114.00 Q 18.00 98.00 31.60 89.58 Z" stroke="url(#vyanaLeftGrad)" stroke-width="32" stroke-linejoin="round" clip-path="url(#vyanaLowerHalfClip)"/>
                        </g>
                        <g transform="translate(390, 160)">
                            <text fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-size="82" letter-spacing="-0.03em" dominant-baseline="central">
                                <tspan font-weight="700">"Vyana"</tspan><tspan font-weight="400">"DB"</tspan>
                            </text>
                        </g>
                    </svg>
                </div>
                <span class="badge">"browser shell"</span>
                <span class="conn-dot" title="connected"></span>
                <span class="current-user" title="Logged in as">
                    "👤 " {move || current_user.get()}
                </span>
                <button class="logout-btn" on:click=move |_| logout()>
                    "Logout"
                </button>
            </header>

            <div class="body">
                // ── sidebar ───────────────────────────────────────────────────
                <aside>
                    // tab strip
                    <div class="sidebar-tabs">
                        <button
                            class=move || if sidebar_tab.get() == "tables" {
                                "sidebar-tab active"
                            } else { "sidebar-tab" }
                            on:click=move |_| set_sidebar_tab.set("tables")>
                            "Tables"
                        </button>
                        <button
                            class=move || if sidebar_tab.get() == "history" {
                                "sidebar-tab active"
                            } else { "sidebar-tab" }
                            on:click=move |_| set_sidebar_tab.set("history")>
                            "History"
                            {move || {
                                let n = history.get().len();
                                if n > 0 { view!{ <span class="hist-badge">{n}</span> }.into_any() }
                                else { view!{ <span></span> }.into_any() }
                            }}
                        </button>
                    </div>

                    // ── Tables panel ──────────────────────────────────────────
                    <div class=move || if sidebar_tab.get() == "tables" {
                        "sidebar-panel"
                    } else { "sidebar-panel hidden" }>
                        <div class="sidebar-header">
                            <span class="sidebar-title">"Tables"</span>
                            <button class="icon-btn" title="Refresh"
                                on:click=move |_| load_tables()>
                                "↻"
                            </button>
                        </div>
                        <ul class="table-list">
                            {move || tables.get().into_iter().map(|t| {
                                let t2 = t.clone();
                                view! {
                                    <li class="table-item"
                                        on:click=move |_| on_table_click(t2.clone())>
                                        <span class="ti">"▦"</span>
                                        <span class="tname">{t}</span>
                                    </li>
                                }
                            }).collect_view()}
                            {move || if tables.get().is_empty() {
                                view!{ <li class="empty-state">"No tables yet"</li> }.into_any()
                            } else { view!{ <span></span> }.into_any() }}
                        </ul>
                    </div>

                    // ── History panel ─────────────────────────────────────────
                    <div class=move || if sidebar_tab.get() == "history" {
                        "sidebar-panel"
                    } else { "sidebar-panel hidden" }>
                        <div class="sidebar-header">
                            <span class="sidebar-title">"Query History"</span>
                            <button class="icon-btn" title="Clear history"
                                on:click=move |_| {
                                    set_history.set(Vec::new());
                                    set_hist_idx.set(None);
                                }>
                                "✕"
                            </button>
                        </div>
                        <ul class="hist-list">
                            {move || {
                                let h = history.get();
                                if h.is_empty() {
                                    view!{
                                        <li class="empty-state">"No queries yet"</li>
                                    }.into_any()
                                } else {
                                    // show newest first
                                    h.into_iter().rev().enumerate().map(|(i, entry)| {
                                        let e2 = entry.clone();
                                        view! {
                                            <li class="hist-item"
                                                on:click=move |_| on_hist_click(e2.clone())>
                                                <span class="hist-num">{i + 1}</span>
                                                <span class="hist-sql">{entry}</span>
                                            </li>
                                        }
                                    }).collect_view().into_any()
                                }
                            }}
                        </ul>
                    </div>
                </aside>

                // ── main panel ────────────────────────────────────────────────
                <main
                    on:mousemove=on_main_mousemove
                    on:mouseup=on_main_mouseup
                    on:mouseleave=on_main_mouseleave
                    style=move || if drag_start.get().is_some() {
                        "user-select:none;cursor:ns-resize"
                    } else { "" }
                >
                    // editor panel
                    <div
                        class="editor-wrap"
                        style=move || format!("height:{}px", editor_height.get())
                    >
                        <textarea
                            class="editor"
                            placeholder="Enter SQL — Ctrl+Enter to run"
                            prop:value=move || sql.get()
                            on:input=move |ev| set_sql.set(event_target_value(&ev))
                            on:keydown=on_keydown
                        />
                        <div class="editor-footer">
                            <span class="hint">"Ctrl+Enter to run  ·  ↑↓ history"</span>
                            <button
                                class="run-btn"
                                disabled=move || loading.get()
                                on:click=move |_| execute()>
                                {move || if loading.get() { "Running…" } else { "Run ▶" }}
                            </button>
                        </div>
                    </div>

                    // splitter divider
                    <div class="divider" on:mousedown=on_divider_mousedown>
                        <span class="divider-grip"></span>
                    </div>

                    // error banner
                    {move || error.get().map(|e| view! {
                        <div class="banner err">{e}</div>
                    })}

                    // result area
                    {move || result.get().map(|r| view! {
                        <div class="result">
                            <div class=move || if r.success { "status ok" } else { "status err" }>
                                {if r.success { "✓" } else { "✗" }}
                                " "
                                {r.message.clone()}
                                {move || if r.rows_affected > 0 {
                                    format!("  ({} row(s) affected)", r.rows_affected)
                                } else { String::new() }}
                            </div>
                            {
                                let cols = r.columns.clone().unwrap_or_default();
                                let rows = r.rows.clone().unwrap_or_default();
                                if cols.is_empty() && rows.is_empty() {
                                    view! { <span></span> }.into_any()
                                } else {
                                    let cols2 = cols.clone();
                                    view! {
                                        <div class="table-wrap">
                                            <table>
                                                <thead>
                                                    <tr>
                                                        {cols.into_iter().map(|c| view! {
                                                            <th>{c}</th>
                                                        }).collect_view()}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {rows.into_iter().map(|row| {
                                                        let cols3 = cols2.clone();
                                                        view! {
                                                            <tr>
                                                                {cols3.into_iter().map(|c| {
                                                                    let cell = match row.get(&c) {
                                                                        Some(serde_json::Value::String(s)) => s.clone(),
                                                                        Some(v) => v.to_string(),
                                                                        None => String::new(),
                                                                    };
                                                                    view! { <td>{cell}</td> }
                                                                }).collect_view()}
                                                            </tr>
                                                        }
                                                    }).collect_view()}
                                                </tbody>
                                            </table>
                                        </div>
                                    }.into_any()
                                }
                            }
                        </div>
                    })}
                </main>
            </div>
        </div>
    }.into_any()
}}
    }
}

// ── entry point ───────────────────────────────────────────────────────────────

fn main() {
    leptos::mount::mount_to_body(App);
}
