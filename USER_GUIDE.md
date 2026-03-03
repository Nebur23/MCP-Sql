# User Guide

This guide shows how to run and use the SQL MCP Server as a beginner.

## 1. Prerequisites

- Bun installed
- SQL Server running and reachable
- A SQL Server login with read access to your target DB

## 2. Configure the Server

### A. Database registry (`config/databases.json`)

Keep this file safe for GitHub by using environment placeholders:

```json
{
  "databases": [
    {
      "name": "my-sqlserver",
      "type": "sqlserver",
      "host": "${DB_SQLSERVER_HOST}",
      "port": "${DB_SQLSERVER_PORT}",
      "user": "${DB_SQLSERVER_USER}",
      "password": "${DB_SQLSERVER_PASSWORD}",
      "database": "${DB_SQLSERVER_DATABASE}",
      "encrypt": "${DB_SQLSERVER_ENCRYPT}",
      "trustServerCertificate": "${DB_SQLSERVER_TRUST_SERVER_CERT}"
    }
  ]
}
```

### B. Environment (`.env`)

Start from `.env.example`:

```bash
cp .env.example .env
```

Set your values:

```env
DB_SQLSERVER_HOST=localhost
DB_SQLSERVER_PORT=1433
DB_SQLSERVER_USER=sa
DB_SQLSERVER_PASSWORD=your_password
DB_SQLSERVER_DATABASE=master
DB_SQLSERVER_ENCRYPT=false
DB_SQLSERVER_TRUST_SERVER_CERT=true
READ_ONLY_MODE=true
```

## 3. Start the server

```bash
bun install
bun run start
```

You should see a log:

`Listening on port http://localhost:4080...`

## 4. Connect MCP client

Endpoint:

`http://localhost:4080/mcp`

For VS Code `.vscode/mcp.json`, use:

```json
{
  "servers": {
    "sql-mcp-server": {
      "url": "http://localhost:4080/mcp",
      "type": "http"
    }
  },
  "inputs": []
}
```

## 5. MCP Request Examples

All requests are JSON-RPC 2.0 and sent via `POST /mcp`.

### initialize

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {}
}
```

### tools/list

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {}
}
```

### tools/call → list_databases

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "list_databases",
    "arguments": {}
  }
}
```

### tools/call → list_tables

```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "tools/call",
  "params": {
    "name": "list_tables",
    "arguments": {
      "database": "my-sqlserver"
    }
  }
}
```

### tools/call → describe_table

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "method": "tools/call",
  "params": {
    "name": "describe_table",
    "arguments": {
      "database": "my-sqlserver",
      "schema": "dbo",
      "table": "Customers",
      "sampleRows": 3
    }
  }
}
```

### tools/call → run_query

```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "method": "tools/call",
  "params": {
    "name": "run_query",
    "arguments": {
      "database": "my-sqlserver",
      "sql": "SELECT TOP 10 * FROM dbo.Customers"
    }
  }
}
```

### resources/list

```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "method": "resources/list",
  "params": {}
}
```

### resources/read

```json
{
  "jsonrpc": "2.0",
  "id": 8,
  "method": "resources/read",
  "params": {
    "uri": "db://database/my-sqlserver/schema-context"
  }
}
```

## 6. Troubleshooting

- `Missing environment variable: ...`
  - Add that variable to `.env`

- `Unknown database connection: ...`
  - Check `name` in `config/databases.json`
  - Match same name in tool arguments

- `MCP error -32000` with read-only message
  - Your query is blocked by `READ_ONLY_MODE=true`
  - Use `SELECT`/`WITH` queries only

- `Unsafe SQL identifier...`
  - Verify schema/table names are exact and valid in SQL Server

## 7. Recommended production hardening

- Keep DB user permissions minimal
- Keep `READ_ONLY_MODE=true` for assistant usage
- Set stricter `MAX_ROWS` and `QUERY_TIMEOUT_MS`
- Do not expose this server publicly without auth/reverse-proxy controls

