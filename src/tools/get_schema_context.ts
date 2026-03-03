import { z } from "zod";
import { buildSchemaContext } from "../context/schema_builder";
import type { RegisteredTool } from "./tool_registry";

const inputSchema = z.object({
  database: z.string().min(1),
  focusQuestion: z.string().min(1).optional(),
  maxTables: z.number().int().min(1).max(50).optional(),
});

export const getSchemaContextTool: RegisteredTool = {
  name: "get_schema_context",
  description:
    "Builds an LLM-friendly schema summary with table purpose hints, columns, FK hints, and row signals.",
  inputSchema: {
    type: "object",
    required: ["database"],
    properties: {
      database: { type: "string" },
      focusQuestion: { type: "string" },
      maxTables: { type: "integer", minimum: 1, maximum: 50 },
    },
    additionalProperties: false,
  },
  execute: async (input: unknown) => {
    const parsed = inputSchema.parse(input ?? {});
    const context = await buildSchemaContext(
      parsed.database,
      parsed.focusQuestion,
      parsed.maxTables
    );
    return {
      database: parsed.database,
      context,
    };
  },
};

