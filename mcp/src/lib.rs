//! vyanadb-mcp — VyanaDB MCP server (Streamable HTTP transport).
//!
//! Mounts five tools at `<host>:<port>/vyana_mcp`:
//!
//!   execute_sql        — run any SQL statement, returns JSON result
//!   list_tables        — list all user tables
//!   describe_table     — column names, types, nullability, indexes
//!   get_stats          — engine storage statistics
//!   list_system_info   — system catalog view schema names & columns
//!
//! The server accepts any type implementing [`McpDatabase`], so it has no
//! compile-time dependency on the `vyanadb` crate — breaking the crate cycle.
//!
//! Usage (in main.rs):
//!
//! ```no_run
//! use std::sync::{Arc, Mutex};
//! use vyanadb_mcp::start;
//! // engine must implement McpDatabase
//! # struct Engine; impl vyanadb_mcp::McpDatabase for Engine {
//! #   fn mcp_execute(&mut self, _: &str) -> vyanadb_mcp::McpExecResult { todo!() }
//! #   fn mcp_list_tables(&self) -> Vec<String> { todo!() }
//! #   fn mcp_describe_table(&self, _: &str) -> Option<vyanadb_mcp::McpTableInfo> { todo!() }
//! #   fn mcp_data_dir(&self) -> String { todo!() }
//! # }
//! let engine = Arc::new(Mutex::new(Engine));
//! std::thread::spawn(move || start(engine, "127.0.0.1", 8080));
//! ```

use std::sync::{Arc, Mutex};

use rmcp::{
    ServerHandler,
    handler::server::{common::Extension, router::tool::ToolRouter, wrapper::Parameters},
    tool, tool_handler, tool_router,
    transport::streamable_http_server::{
        StreamableHttpServerConfig, StreamableHttpService,
        session::local::LocalSessionManager,
    },
};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

// ── Public types used by the trait ───────────────────────────────────────────

/// Result of a SQL execution, returned by [`McpDatabase::mcp_execute`].
pub struct McpExecResult {
    pub success:        bool,
    pub message:        String,
    /// For SELECT: ordered column header names.
    pub select_columns: Vec<String>,
    /// For SELECT: result rows (each row is a vec of display strings).
    pub rows:           Vec<Vec<String>>,
    /// For DESCRIBE / SHOW: column name + annotation pairs.
    pub columns:        Vec<(String, String)>,
    /// For INSERT / UPDATE / DELETE: number of rows affected.
    pub rows_affected:  usize,
}

/// Column metadata returned by [`McpDatabase::mcp_describe_table`].
pub struct McpColumnInfo {
    pub name:        String,
    pub data_type:   String,
    pub nullable:    bool,
    pub primary_key: bool,
}

/// Index metadata returned as part of [`McpTableInfo`].
pub struct McpIndexInfo {
    pub name:      String,
    pub columns:   Vec<String>,
    pub is_unique: bool,
}

/// Table metadata returned by [`McpDatabase::mcp_describe_table`].
pub struct McpTableInfo {
    pub name:    String,
    pub columns: Vec<McpColumnInfo>,
    pub indexes: Vec<McpIndexInfo>,
}

/// Trait that the host crate (`vyanadb`) implements on `Engine` so that
/// `vyanadb-mcp` needs no direct dependency on the `vyanadb` crate.
pub trait McpDatabase: Send + 'static + Sync {
    fn mcp_execute(&mut self, sql: &str) -> McpExecResult;
    fn mcp_list_tables(&self) -> Vec<String>;
    fn mcp_describe_table(&self, name: &str) -> Option<McpTableInfo>;
    fn mcp_data_dir(&self) -> String;

    /// Verify HTTP Basic credentials.  Every MCP request must pass this; the
    /// default denies everything so an implementor cannot expose the endpoint
    /// unauthenticated by accident.
    fn mcp_authenticate(&self, _user: &str, _password: &str) -> bool { false }

    /// Execute `sql` as the authenticated `user`.
    fn mcp_execute_as(&mut self, _user: &str, sql: &str) -> McpExecResult {
        self.mcp_execute(sql)
    }
}

// ── Authentication ────────────────────────────────────────────────────────────

/// Extract `(user, password)` from an `Authorization: Basic …` header.
fn basic_credentials(headers: &axum::http::HeaderMap) -> Option<(String, String)> {
    use base64::Engine as _;
    let value   = headers.get(axum::http::header::AUTHORIZATION)?.to_str().ok()?;
    let encoded = value.strip_prefix("Basic ")?;
    let decoded = base64::engine::general_purpose::STANDARD.decode(encoded.trim()).ok()?;
    let text    = String::from_utf8(decoded).ok()?;
    if let Some((user, password)) = text.split_once(':') {
        Some((user.to_owned(), password.to_owned()))
    } else {
        Some((text, String::new()))
    }
}

/// Reject any request that does not carry valid credentials.
async fn require_auth<D: McpDatabase>(
    axum::extract::State(engine): axum::extract::State<Arc<Mutex<D>>>,
    req:  axum::extract::Request,
    next: axum::middleware::Next,
) -> axum::response::Response {
    use axum::response::IntoResponse;
    let ok = match basic_credentials(req.headers()) {
        Some((user, password)) => engine
            .lock()
            .map(|g| g.mcp_authenticate(&user, &password))
            .unwrap_or(false),
        None => false,
    };
    if ok {
        next.run(req).await
    } else {
        (
            axum::http::StatusCode::UNAUTHORIZED,
            [(axum::http::header::WWW_AUTHENTICATE, "Basic realm=\"vyanadb\"")],
            "authentication required",
        )
            .into_response()
    }
}

// ── Shared engine handle ──────────────────────────────────────────────────────

#[derive(Clone)]
struct VyanaMcpServer<D: McpDatabase> {
    engine:      Arc<Mutex<D>>,
    tool_router: ToolRouter<Self>,
}

impl<D: McpDatabase> VyanaMcpServer<D> {
    fn new(engine: Arc<Mutex<D>>) -> Self {
        Self {
            engine,
            tool_router: Self::tool_router(),
        }
    }
}

#[tool_handler(router = self.tool_router)]
impl<D: McpDatabase> ServerHandler for VyanaMcpServer<D> {}

// ── Tool argument types ───────────────────────────────────────────────────────

/// Arguments for the `execute_sql` tool.
#[derive(Debug, Deserialize, JsonSchema)]
pub struct ExecuteSqlArgs {
    /// The SQL statement to execute against the VyanaDB database.
    pub sql: String,
}

/// Arguments for the `describe_table` tool.
#[derive(Debug, Deserialize, JsonSchema)]
pub struct DescribeTableArgs {
    /// The name of the table to describe (optionally schema-qualified: schema.table).
    pub table: String,
}

// ── Tool implementations ──────────────────────────────────────────────────────

#[tool_router(router = tool_router)]
impl<D: McpDatabase> VyanaMcpServer<D> {
    /// Execute a SQL statement against the VyanaDB database and return the result as JSON.
    #[tool(
        name = "execute_sql",
        description = "Execute a SQL statement against the VyanaDB database and return the result as JSON."
    )]
    fn execute_sql(
        &self,
        Extension(parts): Extension<axum::http::request::Parts>,
        Parameters(args): Parameters<ExecuteSqlArgs>,
    ) -> String {
        let sql = args.sql.trim().to_owned();
        if sql.is_empty() {
            return serde_json::json!({
                "success": false,
                "message": "sql argument must not be empty",
                "rows_affected": 0,
                "rows": []
            })
            .to_string();
        }
        // `require_auth` has already verified these credentials.
        let user = basic_credentials(&parts.headers)
            .map(|(u, _)| u)
            .unwrap_or_else(|| "vyana".to_string());
        let result = self.engine.lock().unwrap().mcp_execute_as(&user, &sql);
        exec_result_to_json(&result)
    }

    /// Return the names of all user tables in the VyanaDB database.
    #[tool(
        name = "list_tables",
        description = "Return the names of all user tables in the VyanaDB database."
    )]
    fn list_tables(&self) -> String {
        let tables = self.engine.lock().unwrap().mcp_list_tables();
        serde_json::json!({ "tables": tables }).to_string()
    }

    /// Return system catalog view schemas.
    #[tool(
        name = "list_system_info",
        description = "Return system catalog view schemas (vy_user, vy_roles, vy_auth_members, vy_privileges, vy_row_policies). Use execute_sql to query them."
    )]
    fn list_system_info(&self) -> String {
        serde_json::json!([
            {
                "name":    "vy_user",
                "columns": ["username", "is_superuser", "can_login", "can_create_db",
                             "can_create_role", "connection_limit", "valid_until",
                             "created_at", "updated_at"]
            },
            {
                "name":    "vy_roles",
                "columns": ["rolename", "description", "created_at", "updated_at"]
            },
            {
                "name":    "vy_auth_members",
                "columns": ["username", "roles"]
            },
            {
                "name":    "vy_privileges",
                "columns": ["rolename", "resource", "privileges"]
            },
            {
                "name":    "vy_row_policies",
                "columns": ["rolename", "table_name", "filter"]
            }
        ])
        .to_string()
    }

    /// Return column names, types, nullability, primary key, and indexes for a user table.
    #[tool(
        name = "describe_table",
        description = "Return column names, types, nullability, primary key, and indexes for a user table."
    )]
    fn describe_table(&self, Parameters(args): Parameters<DescribeTableArgs>) -> String {
        let name = args.table.trim().to_owned();
        if name.is_empty() {
            return serde_json::json!({ "error": "table argument must not be empty" }).to_string();
        }

        let guard = self.engine.lock().unwrap();
        let table = match guard.mcp_describe_table(&name) {
            Some(t) => t,
            None => {
                return serde_json::json!({
                    "error": format!("table {:?} not found", name)
                })
                .to_string();
            }
        };

        #[derive(Serialize)]
        struct ColInfo {
            name:        String,
            data_type:   String,
            nullable:    bool,
            primary_key: bool,
        }

        let cols: Vec<ColInfo> = table
            .columns
            .iter()
            .map(|c| ColInfo {
                name:        c.name.clone(),
                data_type:   c.data_type.clone(),
                nullable:    c.nullable,
                primary_key: c.primary_key,
            })
            .collect();

        let pk: Vec<&str> = table
            .columns
            .iter()
            .filter(|c| c.primary_key)
            .map(|c| c.name.as_str())
            .collect();

        let indexes: Vec<serde_json::Value> = table
            .indexes
            .iter()
            .map(|idx| {
                serde_json::json!({
                    "name":      idx.name,
                    "columns":   idx.columns,
                    "is_unique": idx.is_unique,
                })
            })
            .collect();

        serde_json::json!({
            "table":       table.name,
            "columns":     cols,
            "primary_key": pk,
            "indexes":     indexes,
        })
        .to_string()
    }

    /// Return storage and buffer pool statistics for the VyanaDB engine.
    #[tool(
        name = "get_stats",
        description = "Return storage and buffer pool statistics for the VyanaDB engine."
    )]
    fn get_stats(&self) -> String {
        let guard = self.engine.lock().unwrap();
        serde_json::json!({
            "data_dir": guard.mcp_data_dir(),
            "version":  env!("CARGO_PKG_VERSION"),
        })
        .to_string()
    }
}

// ── JSON serialisation helper ─────────────────────────────────────────────────

fn exec_result_to_json(r: &McpExecResult) -> String {
    let rows: Vec<serde_json::Value> = if !r.select_columns.is_empty() {
        r.rows
            .iter()
            .map(|row| {
                let obj: serde_json::Map<String, serde_json::Value> = r
                    .select_columns
                    .iter()
                    .enumerate()
                    .map(|(i, col)| {
                        let val = row.get(i).cloned().unwrap_or_default();
                        // SQL NULL is rendered as the text "NULL"; emit JSON null.
                        let json_val = if val == "NULL" {
                            serde_json::Value::Null
                        } else {
                            serde_json::Value::String(val)
                        };
                        (col.clone(), json_val)
                    })
                    .collect();
                serde_json::Value::Object(obj)
            })
            .collect()
    } else {
        r.columns
            .iter()
            .map(|(name, ann)| serde_json::json!({ "name": name, "type": ann }))
            .collect()
    };

    serde_json::json!({
        "success":       r.success,
        "message":       r.message,
        "rows_affected": r.rows_affected,
        "rows":          rows,
    })
    .to_string()
}

// ── Public start function ─────────────────────────────────────────────────────

/// Start the MCP server on `<host>:<port>/vyana_mcp` (plaintext) and block.
/// Intended to be run in a background thread.
pub fn start<D: McpDatabase>(engine: Arc<Mutex<D>>, host: &str, port: u16) {
    start_with(engine, host, port, |l| l);
}

/// Like [`start`], but `wrap` turns the bound TCP listener into the listener
/// axum serves on — e.g. a TLS-terminating listener to serve HTTPS.
/// `wrap` runs inside the tokio runtime.
pub fn start_with<D, L, F>(engine: Arc<Mutex<D>>, host: &str, port: u16, wrap: F)
where
    D: McpDatabase,
    L: axum::serve::Listener,
    L::Addr: std::fmt::Debug,
    F: FnOnce(tokio::net::TcpListener) -> L,
{
    let rt = tokio::runtime::Runtime::new().expect("tokio runtime for MCP server");
    let addr = format!("{}:{}", host, port);
    rt.block_on(serve(engine, addr, wrap));
}

async fn serve<D, L, F>(engine: Arc<Mutex<D>>, addr: String, wrap: F)
where
    D: McpDatabase,
    L: axum::serve::Listener,
    L::Addr: std::fmt::Debug,
    F: FnOnce(tokio::net::TcpListener) -> L,
{
    use axum::Router;
    use tokio::net::TcpListener;

    let auth_engine = Arc::clone(&engine);
    let config = StreamableHttpServerConfig::default()
        .with_legacy_session_mode(false)
        .with_json_response(true)
        .with_sse_keep_alive(None);

    let service: StreamableHttpService<VyanaMcpServer<D>, LocalSessionManager> =
        StreamableHttpService::new(
            move || Ok(VyanaMcpServer::new(Arc::clone(&engine))),
            Default::default(),
            config,
        );

    let app = Router::new()
        .nest_service("/vyana_mcp", service)
        .layer(axum::middleware::from_fn_with_state(
            Arc::clone(&auth_engine),
            require_auth::<D>,
        ));

    let listener = TcpListener::bind(&addr)
        .await
        .unwrap_or_else(|e| panic!("MCP server: cannot bind {addr}: {e}"));

    axum::serve(wrap(listener), app)
        .await
        .unwrap_or_else(|e| eprintln!("[mcp] server error: {e}"));
}
