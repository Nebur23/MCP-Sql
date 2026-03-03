# Contributing

Thanks for contributing to SQL MCP Server.

## Project Goals

- Provide an MCP bridge from LLMs to SQL databases
- Keep SQL Server MVP stable and safe
- Expand to Postgres/MySQL/SQLite without breaking architecture

## Ground Rules

- Keep route/controller/service separation
- Keep tool logic one file per tool in `src/tools/`
- Validate all tool inputs with `zod`
- Never bypass `query_guard` for `run_query`
- Return LLM-readable errors (no raw stack dumps)

## Local Setup

1. Install dependencies

```bash
bun install
```

2. Configure env

```bash
cp .env.example .env
```

3. Run server

```bash
bun run start
```

4. Typecheck

```bash
bun run typecheck
```

## Branch and PR Workflow

1. Create a feature branch:

`feature/<short-topic>`

2. Keep PRs focused:
- one architectural concern per PR
- avoid unrelated formatting churn

3. PR must include:
- problem statement
- what changed
- test/verification steps
- safety impact (especially for query execution paths)

## Code Standards

- TypeScript strict-compatible
- Small, composable functions
- No tool logic in controllers
- No DB credentials in source-controlled files
- Use env placeholders in `config/databases.json`

## Security and Secrets

- Never commit `.env`
- Never commit real DB passwords/tokens
- If credentials were exposed, rotate them immediately

## Suggested Commit Style

- `feat: add sqlserver list_tables tool`
- `fix: enforce read-only query guard for run_query`
- `refactor: move mcp dispatch to controller/service layers`
- `docs: add user guide for inspector requests`

## Testing Checklist for DB-facing changes

- `tools/list` returns expected tools
- `tools/call(list_databases)` resolves configured DBs
- `tools/call(list_tables)` works against SQL Server
- `tools/call(describe_table)` handles tables with spaces/accents
- `tools/call(run_query)` blocks write operations in read-only mode
- `resources/read` returns schema context for configured DB

## Roadmap Contributions

High-priority areas:
- complete MCP SDK transport integration
- production-grade drivers for Postgres/MySQL/SQLite
- richer schema context ranking and token budgeting
- query optimization helpers (`EXPLAIN`-style workflows where applicable)

