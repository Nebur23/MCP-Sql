import type { Request, Response } from "express";
import {
  callTool,
  initializeMcp,
  jsonRpcError,
  listPrompts,
  listResources,
  listTools,
  pingMcp,
  readResources,
} from "../services/mcp.service";
import type { JsonRpcId, JsonRpcRequest, ResourceReadParams, ToolCallParams } from "../types";
import { logger } from "../logger";

export const handleMcpRequest = async (req: Request, res: Response): Promise<void> => {
  const body = (req.body || {}) as JsonRpcRequest;
  const method = body.method;
  const id: JsonRpcId = body.id ?? null;

  logger.info(
    {
      httpMethod: req.method,
      path: req.originalUrl,
      rpcMethod: method,
      id,
    },
    "Incoming MCP request"
  );

  if (req.method !== "POST") {
    res.status(405).json(jsonRpcError(id, -32600, "Only POST is supported for MCP"));
    return;
  }

  if (!method || body.jsonrpc !== "2.0") {
    res.status(400).json(jsonRpcError(id, -32600, "Invalid JSON-RPC request"));
    return;
  }

  switch (method) {
    case "initialize":
      res.status(200).json(initializeMcp(id));
      return;
    case "ping":
      res.status(200).json(pingMcp(id));
      return;
    case "tools/list":
      res.status(200).json(listTools(id));
      return;
    case "tools/call":
      res.status(200).json(await callTool(id, (body.params || {}) as ToolCallParams));
      return;
    case "resources/list":
      res.status(200).json(listResources(id));
      return;
    case "resources/read":
      res
        .status(200)
        .json(await readResources(id, (body.params || {}) as ResourceReadParams));
      return;
    case "prompts/list":
      res.status(200).json(listPrompts(id));
      return;
    case "notifications/initialized":
      res.status(204).send();
      return;
    default:
      res.status(200).json(jsonRpcError(id, -32601, `Method not found: ${method}`));
  }
};

