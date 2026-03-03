import "dotenv/config";
import { createServer } from "./server";
import { logger } from "./logger";
import { connectionManager } from "./db/connection";

export const startServer = async (): Promise<void> => {
  const app = createServer();
  const port = Number(process.env.PORT || 4080);

  app.listen(port, () => {
    logger.info(`Listening on port http://localhost:${port}...`);
  });

  const shutdown = async () => {
    logger.info("Shutting down SQL MCP server...");
    await connectionManager.closeAll();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

