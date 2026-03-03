import { readFileSync } from "node:fs";
import path from "node:path";
import { buildSchemaContext } from "../context/schema_builder";
import { connectionManager } from "../db/connection";
import { limits } from "../safety/limits";
import { toolByName, tools } from "../tools";
import type {
  JsonRpcErrorResponse,
  JsonRpcId,
  JsonRpcSuccessResponse,
  ResourceReadParams,
  ToolCallParams,
} from "../types";

export const jsonRpcError = (
  id: JsonRpcId,
  code: number,
  message: string
): JsonRpcErrorResponse => ({
  jsonrpc: "2.0",
  id,
  error: { code, message },
});

export const initializeMcp = (id: JsonRpcId): JsonRpcSuccessResponse => ({
  jsonrpc: "2.0",
  id,
  result: {
    protocolVersion: "2025-06-18",
    capabilities: {
      resources: { listChanged: false },
      tools: { listChanged: false },
      prompts: { listChanged: false },
    },
    serverInfo: {
      name: "sql-mcp-server",
      version: "0.1.0",
    },
  },
});

export const pingMcp = (id: JsonRpcId): JsonRpcSuccessResponse => ({
  jsonrpc: "2.0",
  id,
  result: {},
});

export const listPrompts = (id: JsonRpcId): JsonRpcSuccessResponse => ({
  jsonrpc: "2.0",
  id,
  result: { prompts: [] },
});

export const listTools = (id: JsonRpcId): JsonRpcSuccessResponse => ({
  jsonrpc: "2.0",
  id,
  result: {
    tools: tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    })),
  },
});

export const callTool = async (
  id: JsonRpcId,
  params: ToolCallParams
): Promise<JsonRpcSuccessResponse | JsonRpcErrorResponse> => {
  const toolName = params?.name;
  if (!toolName) {
    return jsonRpcError(id, -32602, "tools/call requires params.name");
  }

  const tool = toolByName.get(toolName);
  if (!tool) {
    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  try {
    const result = await tool.execute(params.arguments ?? {});
    return {
      jsonrpc: "2.0",
      id,
      result: {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool execution failed";
    return jsonRpcError(id, -32000, message);
  }
};

export const listResources = (id: JsonRpcId): JsonRpcSuccessResponse => {
  const dbs = connectionManager.listDatabases();
  return {
    jsonrpc: "2.0",
    id,
    result: {
      resources: [
        {
          uri: "db://sqlserver/guide",
          name: "SQL Server MCP Guide",
          description: "Starter architecture and resource conventions for this server.",
          mimeType: "text/markdown",
        },
        ...dbs.map((db) => ({
          uri: `db://database/${db.name}/schema-context`,
          name: `${db.name} schema context`,
          description: "LLM-friendly schema summary generated from live metadata.",
          mimeType: "text/markdown",
        })),
      ],
    },
  };
};

const buildResourceContent = async (uri: string): Promise<string> => {
  if (uri === "db://sqlserver/guide") {
    const guidePath = path.resolve(process.cwd(), "db.md");
    return readFileSync(guidePath, "utf8");
  }

  const match = uri.match(/^db:\/\/database\/([^/]+)\/schema-context$/);
  if (match) {
    const database = decodeURIComponent(match[1]);
    return buildSchemaContext(database, undefined, limits.schemaMaxTables);
  }

  throw new Error(`Unknown resource URI: ${uri}`);
};

export const readResources = async (
  id: JsonRpcId,
  params: ResourceReadParams
): Promise<JsonRpcSuccessResponse | JsonRpcErrorResponse> => {
  const uri = params?.uri || params?.uris?.[0];
  if (!uri) {
    return jsonRpcError(id, -32602, "resources/read requires params.uri");
  }

  try {
    const text = await buildResourceContent(uri);
    return {
      jsonrpc: "2.0",
      id,
      result: {
        contents: [
          {
            uri,
            mimeType: "text/markdown",
            text,
          },
        ],
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to read resource";
    return jsonRpcError(id, -32004, message);
  }
};

