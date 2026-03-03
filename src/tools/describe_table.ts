import { z } from "zod";
import { connectionManager } from "../db/connection";
import { describeSqlServerTable } from "../db/drivers/sqlserver";
import { limits } from "../safety/limits";
import type { RegisteredTool } from "./tool_registry";

const inputSchema = z.object({
  database: z.string().min(1),
  schema: z.string().min(1).default("dbo"),
  table: z.string().min(1),
  sampleRows: z.number().int().min(1).max(25).optional(),
});

export const describeTableTool: RegisteredTool = {
  name: "describe_table",
  description:
    "Returns columns, types, foreign keys, and sample rows for a specific table.",
  inputSchema: {
    type: "object",
    required: ["database", "table"],
    properties: {
      database: { type: "string" },
      schema: { type: "string", default: "dbo" },
      table: { type: "string" },
      sampleRows: { type: "integer", minimum: 1, maximum: 25 },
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
    const description = await describeSqlServerTable(
      db,
      parsed.schema,
      parsed.table,
      parsed.sampleRows ?? limits.describeSampleRows
    );
    return {
      database: parsed.database,
      ...description,
    };
  },
};

