import type { RegisteredTool } from "./tool_registry";
import { describeTableTool } from "./describe_table";
import { getSchemaContextTool } from "./get_schema_context";
import { listDatabasesTool } from "./list_databases";
import { listTablesTool } from "./list_tables";
import { runQueryTool } from "./run_query";

export const tools: RegisteredTool[] = [
  listDatabasesTool,
  listTablesTool,
  describeTableTool,
  runQueryTool,
  getSchemaContextTool,
];

export const toolByName = new Map<string, RegisteredTool>(
  tools.map((tool) => [tool.name, tool])
);

