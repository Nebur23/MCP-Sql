import express from "express";
import pinoHttp from "pino-http";
import { logger } from "./logger";
import mcpRouter from "./routes/mcp.routes";

export const createServer = () => {
  const app = express();

  app.use(express.json());
  app.use(pinoHttp({ logger }));

  app.get("/", (_req, res) => {
    res.send("SQL MCP Server is running.");
  });

  app.use("/mcp", mcpRouter);

  return app;
};

