import { Router } from "express";
import { handleMcpRequest } from "../controllers/mcp.controller";

const mcpRouter = Router();

mcpRouter.get("/", (_req, res) => {
  res.status(200).json({
    message: "MCP endpoint is available. Use POST /mcp with JSON-RPC payload.",
  });
});

mcpRouter.post("/", handleMcpRequest);

export default mcpRouter;

