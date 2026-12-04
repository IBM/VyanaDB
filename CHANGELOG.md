# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-12-04

### Added

#### Core Engine
- Pure-Rust, single statically-linked binary — no external runtime or system dependencies
- Slotted page storage with fixed 8 KB pages; configurable segment sizes (`dev` 32 MB, `medium` 128 MB, `large` 512 MB)
- Write-Ahead Log with configurable fsync, auto-checkpointing, and full ACID transaction support (`BEGIN` / `COMMIT` / `ROLLBACK`)
- PostgreSQL-style schema namespaces (`CREATE SCHEMA`, `SET SCHEMA`, `SET search_path`, dotted `schema.table` identifiers)
- B+ tree indexes with point, range, `BETWEEN`, and `IN` acceleration; automatic rebuilds after `ALTER TABLE`
- Full constraint enforcement: `PRIMARY KEY`, `UNIQUE`, `NOT NULL`, `CHECK (expr)`, `FOREIGN KEY REFERENCES`
- Expressive SQL: `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `JOIN` (INNER / LEFT / RIGHT / FULL / CROSS), CTEs (`WITH … AS`), subqueries, set operations (`UNION`, `UNION ALL`), aggregates, `CASE … WHEN`
- Bulk loading via `LOAD DATA INFILE` — parallel multi-worker ingestion for CSV, JSON, and JSONL
- Role-Based Access Control (RBAC) — users, roles, table/column privileges, and row-level security policies

#### Native Vector Search
- Native `VECTOR(n)` column type for storing fixed-dimension floating-point embeddings inline with relational data
- Three distance operators: Euclidean L2 (`<->`), Cosine (`<=>`), Inner Product (`<#>`) — with function equivalents `l2_distance()`, `cosine_distance()`, `inner_product()`
- Hybrid search — vector similarity ordering combined with standard SQL `WHERE` filters, joins, and aggregates in a single query

#### Server & Connectivity
- Multi-threaded TCP server on port `8926` with a line-delimited JSON protocol
- Interactive REPL (`vysql>`) with arrow-key history and multi-line SQL support
- Browser-based Web UI / SQL shell on port `8081` with integrated Swagger UI for the REST API
- JDBC driver (`vyanadb-jdbc-<version>.jar`) for Java and DBeaver connectivity
- Built-in Model Context Protocol (MCP) server on port `8080` — exposes `execute_sql`, `list_tables`, `describe_table`, `get_stats`, and `list_system_info` tools for AI clients (Claude, Cursor, etc.)

#### Storage Backends
- Local filesystem storage (default)
- S3 / IBM Cloud Object Storage backend — AWS Signature V4 over HTTPS (rustls); segments, catalog, auth, and indexes stored in bucket under `vyana/` prefix

#### Distribution
- Pre-built binaries for Linux x86_64 / ARM64, macOS Apple Silicon / Intel, Windows x86_64 / ARM64
- Docker / Podman image (`icr.io/cpopen/vyanadb`) — non-root, minimal Debian base
- Helm chart (`deploy/helm/vyanadb`) — single-replica StatefulSet with PVC, optional Web UI and MCP Services, S3 Secret support

[1.0.0]: https://github.com/ibm/vyanadb/releases/tag/v1.0.0
