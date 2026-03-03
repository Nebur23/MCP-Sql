import { z } from "zod";
import { connectionManager } from "../db/connection";
import { listSqlServerTables } from "../db/drivers/sqlserver";
import type { RegisteredTool } from "./tool_registry";

const inputSchema = z.object({
  database: z.string().min(1),
});

export const listTablesTool: RegisteredTool = {
  name: "list_tables",
  description: "Lists tables and estimated row counts for a database.",
  inputSchema: {
    type: "object",
    required: ["database"],
    properties: {
      database: { type: "string" },
    },
    additionalProperties: false,
  },
  execute: async (input: unknown) => {
    const parsed = inputSchema.parse(input ?? {});
    const config = connectionManager.getConfig(parsed.database);
    if (config.type !== "sqlserver") {
      throw new Error(`MVP currently supports only sqlserver. Received: ${config.type}`);
    }

    const db = connectionManager.get(parsed.database);
    const tables = await listSqlServerTables(db);
    return { database: parsed.database, tables };
  },
};

