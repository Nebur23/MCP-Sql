import { z } from "zod";
import { connectionManager } from "../db/connection";
import type { RegisteredTool } from "./tool_registry";

const inputSchema = z.object({});

export const listDatabasesTool: RegisteredTool = {
  name: "list_databases",
  description: "Returns all registered database connections.",
  inputSchema: {
    type: "object",
    properties: {},
    additionalProperties: false,
  },
  execute: async (input: unknown) => {
    inputSchema.parse(input ?? {});
    const databases = connectionManager.listDatabases();
    return { databases };
  },
};

