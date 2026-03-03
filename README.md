# SQL MCP Server

A TypeScript MCP server (Express transport) that connects SQL databases to LLMs.  
Current MVP target is **Microsoft SQL Server** with safe defaults for read-only usage.

## Status

- MVP transport: Express JSON-RPC over `POST /mcp`
- MVP database: SQL Server (`mssql` + `knex`)
- Safety: read-only mode enabled by default
- Implemented MCP methods:
  - `initialize`
  - `ping`
  - `tools/list`
  - `tools/call`
  - `resources/list`
  - `resources/read`

## Architecture

```
src/
  index.ts                  # bootstrap + lifecycle
  server.ts                 # express app setup
  logger.ts                 # pino logger
  controllers/
    mcp.controller.ts       # JSON-RPC method dispatch
  routes/
    mcp.routes.ts           # /mcp route
  services/
    mcp.service.ts          # MCP response orchestration
  db/
    connection.ts           # singleton connection manager + registry loading
    pool.ts                 # knex pool config
    drivers/
      sqlserver.ts          # SQL Server queries/introspection
      postgres.ts           # stub
      mysql.ts              # stub
      sqlite.ts             # stub
  tools/
    list_databases.ts
    list_tables.ts
    describe_table.ts
    run_query.ts
    get_schema_context.ts
  safety/
    query_guard.ts
    limits.ts
  context/
    schema_builder.ts
```

## Quick Start

1. Install dependencies

```bash
bun install
```

2. Copy and edit env

```bash
cp .env.example .env
```

3. Configure DB connection placeholders in `config/databases.json` (already env-based)

```json
{
  "name": "SRVGC-master",
  "type": "sqlserver",
  "host": "${DB_SQLSERVER_HOST}",
  "port": "${DB_SQLSERVER_PORT}",
  "user": "${DB_SQLSERVER_USER}",
  "password": "${DB_SQLSERVER_PASSWORD}",
  "database": "${DB_SQLSERVER_DATABASE}"
}
```

4. Set actual values in `.env`

```env
DB_SQLSERVER_HOST=localhost
DB_SQLSERVER_PORT=1433
DB_SQLSERVER_USER=sa
DB_SQLSERVER_PASSWORD=your_password
DB_SQLSERVER_DATABASE=master
```

5. Run

```bash
bun run start
```

Server base URL: `http://localhost:4080`  
MCP endpoint: `http://localhost:4080/mcp`

## Core Tools

- `list_databases`: list configured connections
- `list_tables`: list tables + row count estimates
- `describe_table`: columns, FK hints, sample rows
- `run_query`: execute query with guard and row limits
- `get_schema_context`: build LLM-friendly schema summary

## Security Notes

- `.env` is ignored by git (`.gitignore`)
- `config/databases.json` uses `${ENV_VAR}` placeholders
- `READ_ONLY_MODE=true` blocks destructive queries in `run_query`
- Raw stack traces are not sent back to MCP clients

## Roadmap (post-MVP)

- Native MCP SDK transport wiring (`@modelcontextprotocol/sdk`)
- Postgres/MySQL/SQLite production drivers
- richer schema context ranking (token budget aware)
- query plan/explain tooling for optimization workflows

## Documentation

- User guide: [USER_GUIDE.md](./USER_GUIDE.md)
- Contribution guide: [CONTRIBUTING.md](./CONTRIBUTING.md)

