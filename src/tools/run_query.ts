import { z } from "zod";
import { connectionManager } from "../db/connection";
import { runSqlServerQuery } from "../db/drivers/sqlserver";
import { limits } from "../safety/limits";
import { assertQueryAllowed } from "../safety/query_guard";
import type { RegisteredTool } from "./tool_registry";

const inputSchema = z.object({
  database: z.string().min(1),
  sql: z.string().min(1),
  maxRows: z.number().int().min(1).max(5000).optional(),
});

export const runQueryTool: RegisteredTool = {
  name: "run_query",
  description: "Runs a SQL query and returns JSON rows. Guarded in read-only mode.",
  inputSchema: {
    type: "object",
    required: ["database", "sql"],
    properties: {
      database: { type: "string" },
      sql: { type: "string" },
      maxRows: { type: "integer", minimum: 1, maximum: 5000 },
    },
    additionalProperties: false,
  },
  execute: async (input: unknown) => {
    const parsed = inputSchema.parse(input ?? {});
    const config = connectionManager.getConfig(parsed.database);
    if (config.type !== "sqlserver") {
      throw new Error(`MVP currently supports only sqlserver. Received: ${config.type}`);
    }

    assertQueryAllowed(parsed.sql, limits.readOnlyMode);

    const db = connectionManager.get(parsed.database);
    const timeoutMs = limits.queryTimeoutMs;
    const maxRows = Math.min(parsed.maxRows ?? limits.maxRows, 5000);

    const queryPromise = runSqlServerQuery(db, parsed.sql, maxRows);
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Query timed out after ${timeoutMs}ms`)), timeoutMs);
    });

    const result = await Promise.race([queryPromise, timeoutPromise]);
    return { database: parsed.database, ...result };
  },
};

