<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)"  srcset="assets/logo-dark.png"/>
  <source media="(prefers-color-scheme: light)" srcset="assets/logo-light.png"/>
  <img src="assets/logo-light.png" alt="VyanaDB" width="420"/>
</picture>

<br/>
<br/>

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Linux%20%7C%20macOS%20%7C%20Windows-lightgrey?logo=linux&logoColor=white)]()
[![Arch](https://img.shields.io/badge/ARM64%20%7C%20AMD64-orange)]()
[![Vector Search](https://img.shields.io/badge/k--NN%20Vector%20Search-blueviolet)]()
[![MCP](https://img.shields.io/badge/MCP%20Server-built--in-green)](https://modelcontextprotocol.io/)

**A fast, self-contained SQL + vector database. Download a binary. Run it. That's the whole install.**

[Installation](#installation) · [Quick Start](#quick-start) · [Client Libraries](#client-libraries) · [Vector Search](#vector-search) · [AI & MCP](#ai--mcp-server) · [Configuration](#configuration) · [Building](#building-from-source) · [FAQ](#faq)

</div>

---

VyanaDB is a SQL database engine written in Rust. It ships as a single statically-linked binary — no runtime, no system dependencies, nothing to configure before the first query. Drop it on a machine and it works.

Under the hood it has what you'd expect from a serious database: ACID transactions backed by a Write-Ahead Log, B+ tree indexes, schema namespaces, full constraint enforcement, and a multi-threaded TCP server. What you probably don't expect is native `VECTOR(n)` similarity search built directly into the SQL engine, a browser-based SQL shell, a JDBC driver, and a built-in [Model Context Protocol](https://modelcontextprotocol.io/) server so your AI tools can query it directly.

It's aimed at developers — local prototyping, AI application backends, integration test harnesses, anywhere you need a real database without the operational weight of a managed one.

> **🛠️ Developer-Focused Database**
> VyanaDB is intentionally designed for **developers and development environments**. It is the ideal companion for local prototyping, AI application development, integration testing, and exploring SQL and vector search without the overhead of a managed server. Production environment support is on the roadmap and may be introduced in a future release.

---

## Installation

Grab the archive for your platform from the [latest release](https://github.com/ibm/vyanadb/releases/latest). No package manager, no compiler, no dependencies.

| Platform | File |
|---|---|
| Linux x86\_64 | `vyanadb-<version>-linux-amd64.tar.gz` |
| Linux ARM64 | `vyanadb-<version>-linux-arm64.tar.gz` |
| macOS Apple Silicon | `vyanadb-<version>-macos-arm64.tar.gz` |
| macOS Intel | `vyanadb-<version>-macos-amd64.tar.gz` |
| Windows x86\_64 | `vyanadb-<version>-windows-amd64.zip` |
| Windows ARM64 | `vyanadb-<version>-windows-arm64.zip` |

Each archive contains the `vyanadb` binary (`vyanadb.exe` on Windows), the JDBC driver `vyanadb-jdbc-<version>.jar`, `LICENSE` and `MANIFEST.txt`. File names include the version, so replace `1.0.0` below with the release you want.

**Linux / macOS:**

```bash
curl -LO https://github.com/ibm/vyanadb/releases/download/v1.0.0/vyanadb-1.0.0-linux-amd64.tar.gz
tar xzf vyanadb-1.0.0-linux-amd64.tar.gz
sudo mv vyanadb-1.0.0-linux-amd64/vyanadb /usr/local/bin/vyanadb
```

**Windows:** Download the `.zip` from the releases page, extract it, and run `vyanadb.exe` from PowerShell or Windows Terminal.

**Verify the download (optional):** each release includes a `SHA256SUMS` file.

```bash
curl -LO https://github.com/ibm/vyanadb/releases/download/v1.0.0/SHA256SUMS
shasum -a 256 -c SHA256SUMS --ignore-missing    # use sha256sum on Linux
```

> The JDBC driver for Java and DBeaver is included in each archive as `vyanadb-jdbc-<version>.jar`.

### Docker / Podman

```bash
docker run -d \
  --name vyanadb \
  -p 8926:8926 \
  -v $(pwd)/data:/home/vyana/data \
  -e VYANADB_HOST=0.0.0.0 \
  icr.io/cpopen/vyanadb:1.0.0
```

The container runs as a non-root user on a minimal Debian base. Data directory, host, port, and storage profile are all configurable via environment variables — see the [Configuration](#configuration) section.

### Kubernetes

<details>
<summary>☸️ Helm Chart</summary>
<br>

The chart in [`deploy/helm/vyanadb`](deploy/helm/vyanadb) runs VyanaDB as a single-replica StatefulSet with a persistent volume. It pulls `icr.io/cpopen/vyanadb` at the chart's `appVersion`.

> VyanaDB is a single-node database. Keep `replicas: 1`; the chart does not support scaling out.

#### Install (local storage)

```bash
helm upgrade --install vyanadb deploy/helm/vyanadb
```

Data, WAL and logs live on a 5 Gi persistent volume (`persistence.size`). After a pod restart, forced deletion or `kill -9`, committed data is recovered from the write-ahead log on startup.

#### Install (S3 / IBM Cloud Object Storage / Google Cloud Storage)

In S3 mode the segments, catalog, auth and indexes are stored in your bucket under the `vyana/` prefix. The WAL and logs stay on the persistent volume, so keep `persistence.enabled=true`.

Any S3-compatible service that accepts AWS Signature V4 and path-style addressing (`<endpoint>/<bucket>/<key>`) can be used. IBM COS, Amazon S3 and Google Cloud Storage are described below. Only IBM COS has been tested end to end.

**Step 1 — create a Secret** that holds the access key ID and secret key (HMAC credentials). This keeps the keys out of Helm values and release history:

```bash
kubectl create secret generic vyanadb-cos \
  --from-literal=access-key="$S3_ACCESS_KEY" \
  --from-literal=secret-key="$S3_SECRET_KEY"
```

**Step 2 — install the chart** with the settings for your provider and point it at the Secret.

**IBM Cloud Object Storage (COS)** — use a COS service credential with HMAC enabled:

```bash
helm upgrade --install vyanadb deploy/helm/vyanadb \
  --set config.storage=s3 \
  --set s3.endpoint=https://s3.us-south.cloud-object-storage.appdomain.cloud \
  --set s3.bucket=<your-bucket> \
  --set s3.region=us-south \
  --set s3.existingSecret=vyanadb-cos
```

The endpoint is the **regional host only** (`https://s3.<region>.cloud-object-storage.appdomain.cloud`). Do not put the bucket name in the host name: VyanaDB addresses objects as `<endpoint>/<bucket>/<key>`.

**Amazon S3** — use the access key ID and secret access key of an IAM user that can read, write, list and delete objects in the bucket:

```bash
helm upgrade --install vyanadb deploy/helm/vyanadb \
  --set config.storage=s3 \
  --set s3.endpoint=https://s3.<aws-region>.amazonaws.com \
  --set s3.bucket=<your-bucket> \
  --set s3.region=<aws-region> \
  --set s3.existingSecret=vyanadb-cos
```

Use the regional endpoint (for example `https://s3.eu-west-1.amazonaws.com`) and set `s3.region` to the same region. A region mismatch fails the signature check.

**Google Cloud Storage (GCS)** — works through its S3-interoperable API with an HMAC key (service account access ID and secret). The service account needs object read/write/delete access to the bucket (for example `roles/storage.objectAdmin`):

```bash
helm upgrade --install vyanadb deploy/helm/vyanadb \
  --set config.storage=s3 \
  --set s3.endpoint=https://storage.googleapis.com \
  --set s3.bucket=<your-gcs-bucket> \
  --set s3.region=auto \
  --set s3.existingSecret=vyanadb-cos
```

VyanaDB detects the GCS endpoint automatically and uses region `auto` if the region is empty or the `us-south` default. The startup check lists one object instead of calling HeadBucket, so the key only needs object-level permissions. Verify a write and a pod restart against your bucket before relying on GCS.

**Step 3 — confirm** the S3 connection check passed:

```bash
kubectl logs vyanadb-0 | grep "Checking S3"
```

For quick tests you can pass `--set s3.accessKey=… --set s3.secretKey=…` instead of `s3.existingSecret`, and the chart creates the Secret. The keys are then stored in the Helm release, so avoid this outside testing.

Notes:

- The entrypoint writes the S3 settings, including the keys, into `vyanadb.config` on the volume (file mode `600`). They are not passed as command-line arguments.
- Do not switch an existing release between `local` and `s3` on the same volume. Use a new volume for the other mode.
- `BACKUP` and `RESTORE` are unavailable in S3 mode.

#### Web UI and MCP

```bash
helm upgrade --install vyanadb deploy/helm/vyanadb --reuse-values \
  --set config.webUi.enabled=true \
  --set config.mcp.enabled=true
```

| Service | Port | Default type |
|---|---|---|
| `<release>` | 8926 (SQL) | `ClusterIP` |
| `<release>-webui` (only when enabled) | 8081 | `NodePort` |
| `<release>-mcp` (only when enabled) | 8080 | `ClusterIP` |

Each Service has its own `type` and `nodePort` setting (`service.*`, `config.webUi.service.*`, `config.mcp.service.*`). The web UI uses HTTP Basic authentication over plain HTTP, so put TLS in front of it before exposing it outside the cluster.

```bash
# minikube
minikube service vyanadb-webui

# any cluster
kubectl port-forward svc/vyanadb-webui 8081:8081
kubectl port-forward svc/vyanadb 8926:8926
```

The MCP server only accepts requests whose `Host` header is `localhost`, `127.0.0.1` or `::1`. Reach it through a port-forward and connect to `http://localhost:8080/vyana_mcp`. Calls through the Service name, a NodePort or a LoadBalancer are rejected with `403`.

#### Main values

| Value | Default | Description |
|---|---|---|
| `image.repository` / `image.tag` | `icr.io/cpopen/vyanadb` / chart `appVersion` | Image to run |
| `config.storage` | `local` | `local` or `s3` |
| `config.database` | `vyanadb` | Default database name |
| `config.mode` | `""` | Tuning profile: `dev` (small buffers, WAL fsync off) or `prod` (large buffers, production WAL) |
| `config.segmentSize` | `""` | Override segment size: `dev`, `medium`, or `large`. Empty = use the mode's default |
| `config.webUi.enabled` / `config.mcp.enabled` | `false` | Enable the web UI / MCP server and their Services |
| `s3.endpoint`, `s3.bucket`, `s3.region` | `""` / `""` / `""` | Object storage location (S3 mode) |
| `s3.existingSecret` | — | Secret holding the keys (`access-key`, `secret-key` by default; rename with `s3.accessKeyKey`, `s3.secretKeyKey`) |
| `persistence.enabled` / `persistence.size` | `true` / `5Gi` | Persistent volume for the data directory |

See [`values.yaml`](deploy/helm/vyanadb/values.yaml) for every option.

#### Uninstall

```bash
helm uninstall vyanadb
kubectl delete pvc data-vyanadb-0   # also deletes the local data, WAL and logs
```

Data in an S3 bucket is not deleted.

</details>

---

## Quick Start

All examples assume `vyanadb` is on your `PATH`. If you haven't moved the binary, prefix commands with `./`.

### Login & Security Model

Every way of using VyanaDB requires a login identity.

- **Local Embedded / CLP access:** A new database starts with the built-in superuser account **`vyana`**, which is **strictly passwordless and restricted exclusively to local CLI / embedded usage**.
- **Remote / Network access:** For security, user `vyana` is **rejected on all network/remote interfaces** (TCP daemon, remote CLI `--host`, JDBC, Web UI, MCP, and REST API). Remote connections strictly require creating a dedicated user with a password using the local CLI first:
  ```sql
  CREATE USER admin WITH PASSWORD 'YourSecret123!' SUPERUSER;
  ```
- **Passwordless enforcement:** `vyana` is permanently passwordless (`ALTER USER vyana WITH PASSWORD ...` is disallowed).

- **Interactive shell (local):** prompts for the user. When logging in as `vyana` (passwordless), it enters the shell directly without asking for a password.
- **`--query` / `--file` (local):** pass `--user vyana` (password is omitted or empty).
- **Network / Remote clients (JDBC, Web UI, MCP, `--host` CLI):** provide the created user and password.
- Without credentials, or with wrong credentials, the command exits with status 1 and runs nothing.

### Interactive shell

```bash
vyanadb --data-dir ./mydb
```

After you log in, this opens a raw-mode REPL with arrow-key history and multi-line SQL support. Statements end with `;`.

```
vysql> CREATE TABLE users (id INTEGER PRIMARY KEY, name VARCHAR(100), email TEXT);
vysql> INSERT INTO users VALUES (1, 'Alice', 'alice@example.com');
vysql> SELECT * FROM users;
  id │  name   │  email
  ───┼─────────┼───────────────────
   1 │  Alice  │  alice@example.com
  ✓  1 row(s)
vysql> exit
```

### Run a single query

```bash
# Default vyana user is passwordless
vyanadb --data-dir ./mydb --user vyana --query "SELECT COUNT(*) FROM users;"
```

### Execute a SQL script

```bash
VYANADB_USER=vyana vyanadb --data-dir ./mydb --file ./schema.sql
```

Scripts support multiple statements, line comments (`--`), block comments (`/* */`), and continue past individual statement errors.

### Start the TCP server

```bash
vyanadb --data-dir ./mydb --server --host 0.0.0.0 --port 8926
```

Every TCP connection must log in before it can run SQL. Remote connections must use a user created via local CLI with a password (user `vyana` is restricted to local CLI only):

```bash
# First create a user via local CLI:
vyanadb --data-dir ./mydb --user vyana --query "CREATE USER admin WITH PASSWORD 'mypassword' SUPERUSER;"

# Connect remotely from another terminal:
vyanadb --host 127.0.0.1 --port 8926 --user admin --password mypassword --query "SELECT 1;"

# Or using environment variables:
VYANADB_USER=admin VYANADB_PASSWORD=mypassword \
  vyanadb --host 127.0.0.1 --port 8926 --query "SELECT 1;"
```

Or put it in `mydb/vyanadb.config` so you don't have to type the flags every time:

```ini
server = true
host   = 0.0.0.0
port   = 8926
```

### Enable the browser SQL shell

Add to `vyanadb.config`:

```ini
web_ui      = true
web_ui_port = 8081
```

Open `http://localhost:8081` — there's an interactive SQL editor and Swagger UI for the REST API. Log in with the username and password created via local CLI (e.g. `admin` / `mypassword`).

---

## Client Libraries

VyanaDB uses a simple line-delimited TCP protocol on port `8926`. Send a SQL statement ending in `;\n`, get back a JSON line. There's no official client package yet, but connecting from any language is a few lines of code.

<details>
<summary><strong>Python</strong></summary>
<br>

```python
import socket, json

class VyanaDB:
    def __init__(self, host="127.0.0.1", port=8926):
        self.sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.sock.connect((host, port))
        self.reader = self.sock.makefile("r", encoding="utf-8")
        self.reader.readline()  # server greeting: "VYANADB/1 OK <database>"

    def query(self, sql: str) -> dict:
        self.sock.sendall((sql.strip().rstrip(";") + ";\n").encode())
        return json.loads(self.reader.readline())

    def close(self):
        self.sock.sendall(b"QUIT\n")
        self.sock.close()

    def __enter__(self): return self
    def __exit__(self, *_): self.close()
```

```python
with VyanaDB() as db:
    db.query("CREATE TABLE IF NOT EXISTS events (id SERIAL PRIMARY KEY, name TEXT, ts TIMESTAMP);")
    db.query("INSERT INTO events (name, ts) VALUES ('signup', NOW());")
    print(db.query("SELECT * FROM events;")["rows"])
```

**NumPy vectors:** Convert an embedding array before inserting:

```python
import numpy as np

def to_vec(arr: np.ndarray) -> str:
    return "[" + ",".join(f"{v:.6f}" for v in arr) + "]"

with VyanaDB() as db:
    vec = to_vec(np.random.randn(1536).astype(np.float32))
    db.query(f"INSERT INTO docs (title, embedding) VALUES ('intro', '{vec}');")
```

</details>

<details>
<summary><strong>Node.js / TypeScript</strong></summary>
<br>

```typescript
import * as net from 'net';

function query(sql: string, host = '127.0.0.1', port = 8926): Promise<any> {
  return new Promise((resolve, reject) => {
    let buf = '', ready = false;
    const conn = net.createConnection({ host, port });

    conn.on('data', chunk => {
      buf += chunk.toString();
      if (!ready && buf.includes('\n')) {
        ready = true;
        buf = buf.slice(buf.indexOf('\n') + 1);
        conn.write(sql.replace(/;?\s*$/, ';\n'));
        return;
      }
      if (ready && buf.includes('\n')) {
        conn.write('QUIT\n');
        conn.end();
        try { resolve(JSON.parse(buf.trim())); }
        catch (e) { reject(e); }
      }
    });

    conn.on('error', reject);
  });
}
```

```typescript
await query("CREATE TABLE IF NOT EXISTS posts (id SERIAL PRIMARY KEY, title TEXT);");
const res = await query("SELECT * FROM posts;");
console.log(res.rows);
```

</details>

<details>
<summary><strong>HTTP / REST</strong></summary>
<br>

When `web_ui = true`, every language with an HTTP client works out of the box (HTTP Basic auth with passwordless `vyana:` is supported):

```bash
curl -s -X POST http://localhost:8081/api/v1/execute \
  -u "admin:mypassword" \
  -H "Content-Type: application/json" \
  -d '{"sql": "SELECT * FROM users LIMIT 5;"}' | jq
```

The response includes `columns`, `rows`, and `rows_affected`. Full Swagger docs are at `http://localhost:8081`.

</details>

<details>
<summary><strong>Java / JDBC</strong></summary>
<br>

Download `vyanadb-jdbc-<version>.jar` from the release archive and add it to your classpath. No other dependencies.

```java
// Connect as created user with password
String url = "jdbc:vyanadb://127.0.0.1:8926/vyanadb?user=admin&password=mypassword";

try (Connection conn = DriverManager.getConnection(url);
     Statement  stmt = conn.createStatement()) {

    stmt.executeUpdate("CREATE TABLE products (id INT PRIMARY KEY, name VARCHAR(100), price DECIMAL(10,2));");
    stmt.executeUpdate("INSERT INTO products VALUES (1, 'Widget', 9.99);");

    ResultSet rs = stmt.executeQuery("SELECT * FROM products;");
    while (rs.next()) {
        System.out.printf("%d  %s  $%.2f%n",
            rs.getInt("id"), rs.getString("name"), rs.getDouble("price"));
    }
}
```

Connection URL: `jdbc:vyanadb://<host>:<port>/<database>?user=<name>[&password=<pw>]`

Authentication is required. Pass `user` and `password` as connection properties, or in the URL as `?user=<name>&password=<pw>` (percent-encoded). User `vyana` is restricted to local CLI and cannot connect over JDBC; create a user with a password via local CLI first. A rejected login throws `SQLException` with SQLState `28000`.

</details>

<details>
<summary><strong>DBeaver</strong></summary>
<br>

1. Start VyanaDB: `vyanadb --data-dir ./data --server --port 8926`
2. In DBeaver: **Database → Driver Manager → New**
   - Driver Name: `VyanaDB`
   - Class Name: `com.vyanadb.jdbc.VyanaDriver`
   - URL Template: `jdbc:vyanadb://{host}:{port}/{database}`
   - Default Port: `8926`
3. Libraries tab → **Add File** → select `vyanadb-jdbc-<version>.jar`
4. Create a new connection with the VyanaDB driver, enter your **Username** and **Password** (e.g. `admin` / `mypassword`), and connect.

</details>

---

## Vector Search

VyanaDB stores embedding vectors in the same table as your relational data. There's no separate vector store to sync, no external service to run.

### Define a vector column

```sql
CREATE TABLE documents (
    id         BIGINT PRIMARY KEY,
    title      TEXT    NOT NULL,
    source     VARCHAR(50),
    embedding  VECTOR(1536) NOT NULL
);
```

Any dimension works. Common ones: `384` (MiniLM / sentence-transformers), `768` (BERT, nomic-embed-text), `1536` (OpenAI ada-002 / text-embedding-3-small), `3072` (text-embedding-3-large).

### Insert

```sql
INSERT INTO documents (id, title, source, embedding) VALUES
    (1, 'Getting started with Rust', 'blog',  '[0.012, -0.451, 0.982, ...]'),
    (2, 'Vector databases explained',  'docs', '[-0.081, 0.224, 0.518, ...]');
```

VyanaDB enforces dimension length on insert — the right number of floats or it errors immediately.

### Similarity search

```sql
-- 5 most similar documents (cosine distance)
SELECT id, title, embedding <=> '[0.025, -0.412, ...]' AS dist
FROM documents
ORDER BY dist ASC
LIMIT 5;
```

Three distance metrics are available:

| Operator | Metric | When to use |
|---|---|---|
| `<->` | Euclidean L2 | Image embeddings, geometric similarity |
| `<=>` | Cosine | Text semantic search (most common) |
| `<#>` | Inner product | Pre-normalized unit vectors |

All three have function equivalents: `l2_distance()`, `cosine_distance()`, `inner_product()`. Operator and function forms return identical values, and spaces around the operator are optional (`embedding<=>'[...]'`).

```sql
-- These three are equivalent
SELECT id, embedding <=> '[0.1, 0.2, 0.3]'              AS dist FROM documents;
SELECT id, cosine_distance(embedding, '[0.1, 0.2, 0.3]') AS dist FROM documents;
SELECT id, COSINE_DISTANCE(embedding, '[0.1, 0.2, 0.3]') AS dist FROM documents;

-- L2 and inner product
SELECT id, l2_distance(embedding, '[0.1, 0.2, 0.3]')    AS dist FROM documents;
SELECT id, embedding <#> '[0.1, 0.2, 0.3]'              AS dist FROM documents;
```

`<#>` / `inner_product()` return the **negative** dot product, so ascending order puts the most similar rows first.

### Similarity score

Turn a cosine distance into a similarity score (1 = identical, 0 = orthogonal, -1 = opposite):

```sql
SELECT id, title, 1 - (embedding <=> '[0.025, -0.412, ...]') AS similarity
FROM documents
ORDER BY similarity DESC
LIMIT 5;
```

Because `ORDER BY` sorts the alias here, `DESC` is allowed. Rows with a NULL embedding get a NULL score.

### Radius search (distance in `WHERE`)

Filter by a distance threshold with any comparison operator (`<`, `<=`, `>`, `>=`, `=`, `!=`):

```sql
-- Everything within cosine distance 0.2 of the query
SELECT id, title
FROM documents
WHERE embedding <=> '[0.025, -0.412, ...]' < 0.2;

-- Function form, combined with other predicates, nearest first
SELECT id, title
FROM documents
WHERE cosine_distance(embedding, '[0.025, -0.412, ...]') < 0.5
  AND source = 'blog'
ORDER BY embedding <=> '[0.025, -0.412, ...]'
LIMIT 10;

-- Also works in UPDATE and DELETE
DELETE FROM documents WHERE embedding <-> '[0.0, 0.0, 0.0, ...]' < 0.001;
```

Rows with a NULL embedding are never matched.

### Vector search with JOINs

Qualified column names work in `ORDER BY`, `WHERE` and the select list:

```sql
SELECT d.id, d.title, c.name, d.embedding <=> '[0.025, -0.412, ...]' AS dist
FROM documents d
JOIN categories c ON d.category_id = c.id
WHERE d.embedding <=> '[0.025, -0.412, ...]' < 0.5
ORDER BY dist
LIMIT 10;
```

### Hybrid search

Because it's all one table, you can mix vector similarity with any SQL predicate:

```sql
SELECT id, title, embedding <=> '[0.025, -0.412, ...]' AS dist
FROM documents
WHERE source = 'blog'
  AND created_at >= '2024-01-01'   -- created_at is a DATE column
ORDER BY dist ASC
LIMIT 10;
```

No joins across systems, no consistency issues. The filter runs first, then the distance ranking applies to the filtered set.

### Limitations

- **Exact search only.** Every query scans all candidate rows and computes the exact distance. There is no approximate-nearest-neighbour (ANN) index such as HNSW or IVF yet.
- **Direct distance sorts are ascending only.** `ORDER BY embedding <=> '[...]' DESC` is rejected. For "most similar first", sort ascending on the distance, or sort a similarity alias descending as shown above.
- **The distance must be the only sort key.** `ORDER BY embedding <=> '[...]', id` is rejected.
- **Query vectors must be quoted in `ORDER BY`.** Write `ORDER BY embedding <-> '[1,0,0]'`, not `ORDER BY embedding <-> [1,0,0]`. Unquoted `[...]` literals are accepted in `INSERT`.
- **Thresholds must be numeric literals.** `WHERE embedding <=> '[...]' < 0.2` works; comparing a distance to another column or a subquery does not.
- **The left side of a threshold must be a vector column.** An unknown column or a non-vector column returns an error.
- **Dimensions must match.** Inserting a wrong-length vector errors. At query time a wrong-length query vector gives a NULL distance, and in `WHERE` that row is excluded. A zero vector gives a NULL cosine distance.
- **Dates in hybrid filters.** `TIMESTAMP` columns need a full literal such as `'2024-01-01 00:00:00'`; a date-only string like `'2024-01-01'` is only accepted for `DATE` columns.

---

## AI & MCP Server

VyanaDB includes a built-in [Model Context Protocol](https://modelcontextprotocol.io/) server. Point Claude, Cursor, or any MCP client at it and your AI assistant can introspect your schema, run queries, and work with your data directly.

### Enable it

```ini
# in <data-dir>/vyanadb.config
mcp      = true
mcp_port = 8080
```

Endpoint: `http://127.0.0.1:8080/vyana_mcp`

### Authentication

Every MCP request needs a VyanaDB user name and password sent as HTTP Basic credentials (`Authorization: Basic base64(user:password)`). There is no anonymous access.

- Remote interfaces (including MCP) strictly require a user created via local CLI with a password (e.g. `mcpuser:secret`). User `vyana` is restricted to local CLI only and is rejected on MCP with `401`.
- A missing header, an unknown user or a wrong password returns `401 authentication required`. So does a valid login while that user already has another connection open (each user is limited to one), so give the MCP client its own user.
- A `Host` header other than `localhost`, `127.0.0.1` or `::1` returns `403`.
- `execute_sql` runs as the authenticated user, so that user's roles, table and column privileges and row policies apply. Give AI clients a dedicated least-privilege account.
- Credentials are only base64-encoded. Enable `tls = true` for any connection that leaves your machine.

Generate the header value with `printf 'user:password' | base64`. For example, `admin:mypassword` is `YWRtaW46bXlwYXNzd29yZA==`. Clients that connect without credentials receive `401`.

### Connect Claude Code

```bash
claude mcp add vyanadb --transport http http://127.0.0.1:8080/vyana_mcp \
  --header "Authorization: Basic $(printf 'admin:mypassword' | base64)"
```

### Connect Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "vyanadb": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "http://127.0.0.1:8080/vyana_mcp",
               "--header", "Authorization:${VYANADB_MCP_AUTH}"],
      "env": { "VYANADB_MCP_AUTH": "Basic YWRtaW46bXlwYXNzd29yZA==" }
    }
  }
}
```

### Connect Cursor

Add to `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "vyanadb": {
      "url": "http://127.0.0.1:8080/vyana_mcp",
      "headers": { "Authorization": "Basic dnlhbmE6" }
    }
  }
}
```

The server exposes five tools: `execute_sql`, `list_tables`, `describe_table`, `get_stats`, and `list_system_info`. Your AI client discovers them automatically on connection.

---

## Configuration

VyanaDB reads `<data-dir>/vyanadb.config` on startup. CLI flags override file settings. If the file doesn't exist, it's created automatically with defaults.

A minimal server config:

```ini
server   = true
host     = 0.0.0.0
port     = 8926

web_ui      = true
web_ui_port = 8081

mcp      = true
mcp_port = 8080
```

Storage profiles set memory and segment allocation:

```bash
vyanadb --data-dir ./mydb --mode dev    # small buffers, fast startup, WAL fsync off
vyanadb --data-dir ./mydb --mode prod   # large buffers, production WAL settings
```

In Docker and Helm the same profiles are selected with `VYANADB_MODE=dev|prod` (Helm: `config.mode`). Individual values such as `VYANADB_BUFFER_POOL_SIZE` (Helm: `config.bufferPoolSize`) override the profile.

S3 / IBM Cloud Object Storage:

```ini
storage           = s3
s3_endpoint   = https://s3.us-south.cloud-object-storage.appdomain.cloud
s3_access_key = <key>
s3_secret_key = <secret>
s3_bucket     = my-bucket
s3_region     = us-south
```

Full configuration reference is in the [docs](https://github.com/ibm/vyanadb/releases).

### TLS (1.2 / 1.3)

The TCP server, Web UI and MCP server can be served over TLS. Only TLS 1.2 and 1.3 are supported. When TLS is on, plaintext connections are refused and the server never falls back to plaintext.

```ini
tls             = true
tls_cert        = /etc/vyanadb/server.pem
tls_key         = /etc/vyanadb/server.key
tls_min_version = 1.2                       # 1.2 | 1.3
```

For a self-signed test certificate, include `basicConstraints=critical,CA:FALSE`. A self-signed certificate that `openssl` marks as a CA is rejected by the client with `CaUsedAsEndEntity`:

```bash
openssl req -x509 -newkey rsa:2048 -nodes -keyout server.key -out server.pem \
  -days 365 -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
  -addext "basicConstraints=critical,CA:FALSE"
```

---

## ⚠️ Known Limitations

These behaviours are not supported, or differ from what you may expect coming from PostgreSQL or MySQL. A workaround is given where one exists.

### UUID columns are not auto-generated when omitted (`UUID_V4`, `UUID_V7`)

Leaving a `UUID_V4` or `UUID_V7` column out of an `INSERT` stores `NULL`, unless the column is the `PRIMARY KEY` (a `UUID_V7` primary key is generated). Ask for a generated value with a `DEFAULT`:

```sql
-- trace and other are NULL when omitted:
CREATE TABLE events (id SERIAL PRIMARY KEY, trace UUID_V4, other UUID_V7);

-- generated on every INSERT that omits them:
CREATE TABLE events (
    id    SERIAL PRIMARY KEY,
    trace UUID_V4 DEFAULT UUID_V4(),
    other UUID_V7 DEFAULT UUID_V7()
);
```

### `TIMESTAMP` takes date/time strings, not integers

- Write `TIMESTAMP` values as `'YYYY-MM-DD HH:MM:SS'`. An integer literal is rejected (`integer value is not valid for a column of type Timestamp`), and `WHERE t < 1718000000` fails. Compare against a string: `WHERE t < '2024-06-10 07:46:40'`.
- A date-only string such as `'2024-02-29'` is not accepted for a `TIMESTAMP` column. Add a time: `'2024-02-29 00:00:00'`.
- `DEFAULT <integer>` on a `TIMESTAMP` column is read as **nanoseconds** since the Unix epoch, not seconds, so `DEFAULT 1718000000` gives `1970-01-01 00:00:01`. Use a string default or `DEFAULT NOW()`.

### Tables without a primary key get a hidden `id` column

Every table needs a primary key. If no column is declared `PRIMARY KEY`, VyanaDB promotes an existing column named `id`. If there is none, it adds a hidden auto-incrementing `id SERIAL PRIMARY KEY` as the first column. It appears in `SELECT *` and `DESCRIBE`, so list the target columns in `INSERT ... VALUES`. Declare your own `PRIMARY KEY` to avoid it.

### SQL text must be ASCII

A non-ASCII character anywhere in an SQL statement is rejected with `parse error: non-ASCII characters in SQL statements are not supported`, for example `INSERT INTO t VALUES (1, 'héllo')`.

- **Loading data is not affected.** `LOAD DATA INFILE` reads UTF-8 files, so non-ASCII text in CSV, JSON and JSONL files is stored and returned correctly.
- **Escapes are not decoded.** `'h\u00e9llo'` is accepted but stored as the literal characters `h\u00e9llo`.

### Query results over TCP, REST and MCP are objects, not arrays

Each row is an object keyed by column name, so `row[0]` does not work. Use the `select_columns` list for column order:

```python
res = db.query("SELECT id, name FROM users;")
for row in res["rows"]:
    print([row[c] for c in res["select_columns"]])
```

---

## FAQ

**Do I need to install Rust or compile anything?**
No. The binary in each release is fully self-contained — download, make executable, run.

**What's the difference between VyanaDB and SQLite?**
SQLite is single-writer and has no TCP server. VyanaDB is multi-client, runs as a server daemon, has native vector search, a Web UI, RBAC with row-level security, S3 storage, and a built-in MCP endpoint. Both ship as a single binary with no external dependencies.

**Is it production-ready?**
It's designed and tested for developer workflows — local backends, AI apps, integration test harnesses. Production hardening (HA replication, ANN indexing) is on the roadmap.

**How fast is vector search?**
VyanaDB does exact k-NN scans. Accurate results on datasets that fit in your buffer pool are fast: a top-10 cosine query over about 4,000 rows of 16 dimensions took roughly 4 ms in a release build. Every query scans all candidate rows, so time grows linearly with table size. For million-vector scale with sub-millisecond requirements, approximate HNSW/IVF indexing is coming.

**Are the nearest-neighbour results exact?**
Yes — they are the true nearest neighbours, not an approximation. The test suite checks every distance metric, filtered queries, `OFFSET`, and `DELETE` / `UPDATE` / `INSERT` plus a restart against an independently computed brute-force ranking. Rows whose distances differ only by float rounding can appear in either order.

**What ports does it use?**
`8926` (TCP), `8081` (Web UI), `8080` (MCP). All are configurable.

**Can I use it as an embedded library?**
Yes — link `vyanadb::engine::Engine` directly into a Rust application. The REPL, server, and library all share the same engine core.

---

## Building from Source

This repository contains the open-source components around VyanaDB: the JDBC driver, the Web UI, the MCP server library and the Helm chart. The database engine itself is distributed only as prebuilt binaries (see [Installation](#installation)).

### JDBC driver

Requires JDK 11 or later and [Maven](https://maven.apache.org/).

```bash
cd jdbc
mvn package
```

The driver is written to `jdbc/jar/vyanadb-jdbc-<version>.jar`. It has no runtime dependencies.

`mvn package` also runs the unit tests, which use an in-process fake server. The integration tests need a real engine and are skipped unless you point them at a VyanaDB binary:

```bash
VYANADB_BIN=/path/to/vyanadb mvn test
```

### Web UI

Requires [Rust](https://rustup.rs/), the WebAssembly target and [Trunk](https://trunkrs.dev/).

```bash
rustup target add wasm32-unknown-unknown
cargo install trunk --locked
cd assets/webui
RUSTFLAGS="--remap-path-prefix=$HOME=~" trunk build --release
```

The output (`index.html`, JavaScript, CSS and `.wasm`) is written to `assets/webui/dist/`.

- Build with the committed `Cargo.lock`. `wasm-bindgen` is pinned to an exact version in `Cargo.toml`, and Trunk downloads the matching `wasm-bindgen-cli`.
- The `--remap-path-prefix` flag keeps your home directory path out of the compiled `.wasm`. Leave it out if you don't care.

### MCP server library

`mcp/` is a Rust library (`vyanadb-mcp`), not a standalone program. The engine embeds it by implementing the `McpDatabase` trait. To check that it compiles:

```bash
cd mcp
cargo build --release
```

---

## Documentation

Full documentation lives alongside the binary releases. Topics include:

- Installation & binaries
- CLI reference (all flags)
- SQL reference — data types, statements, functions
- Vector search guide
- Bulk loading (`LOAD DATA INFILE` for CSV / JSON / JSONL)
- Connectivity — Python, Node.js, JDBC, Wire Protocol
- Security — users, roles, row-level policies, TLS
- Storage & durability — WAL, crash recovery, backup & restore
- Architecture overview
- Roadmap

---

## License

[MIT](LICENSE)