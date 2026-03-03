# MCP Database Resources

This document defines starter MCP resources for a database-backed server.

## Goals

- Expose database metadata as MCP `resources`.
- Keep resource URIs predictable and easy to parse in code.
- Provide a minimal contract for `resources/list` and `resources/read`.

## Resource URI Design

Use the `db://` scheme.

### 1. List of tables

- URI: `db://tables`
- Description: Returns all available table names.
- MIME type: `application/json`

Example content:

```json
{
  "tables": ["users", "orders", "products"]
}
```

### 2. Table schema

- URI: `db://table/{tableName}/schema`
- Description: Returns columns, types, nullability, and key info for one table.
- MIME type: `application/json`

Example content:

```json
{
  "table": "users",
  "columns": [
    { "name": "id", "type": "uuid", "nullable": false, "primaryKey": true },
    { "name": "email", "type": "varchar", "nullable": false, "primaryKey": false }
  ]
}
```

### 3. Table sample rows

- URI: `db://table/{tableName}/rows?limit=20`
- Description: Returns sampled rows from one table.
- MIME type: `application/json`

Example content:

```json
{
  "table": "users",
  "limit": 2,
  "rows": [
    { "id": "u1", "email": "a@example.com" },
    { "id": "u2", "email": "b@example.com" }
  ]
}
```

## MCP Method Mapping

### `resources/list`

Return resources like:

```json
{
  "resources": [
    {
      "uri": "db://tables",
      "name": "Database Tables",
      "description": "List of all tables",
      "mimeType": "application/json"
    },
    {
      "uri": "db://table/users/schema",
      "name": "users schema",
      "description": "Column definitions for users table",
      "mimeType": "application/json"
    }
  ]
}
```

### `resources/read`

- Accepts one resource URI.
- Returns a `contents` array with `uri`, `mimeType`, and `text`.

Example:

```json
{
  "contents": [
    {
      "uri": "db://tables",
      "mimeType": "application/json",
      "text": "{\"tables\":[\"users\",\"orders\",\"products\"]}"
    }
  ]
}
```

## Validation Rules

- Reject unknown URIs with JSON-RPC `-32602` (invalid params).
- Reject unknown tables with JSON-RPC `-32004` (not found, custom server code).
- Apply a max `limit` for row sampling (recommended: 100).

## Next Implementation Steps

1. Add `resources/read` handler in your controller.
2. Add URI parser helpers in `Services/mcp.service.ts`.
3. Start with mock data, then connect to your real database client.
