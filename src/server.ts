import "dotenv/config";
import "reflect-metadata";
import app from "./app.js";
import { closeDatabase, connectDatabase } from "./config/database.js";

const port = Number(process.env.PORT) || 3000;

async function startServer(): Promise<void> {
  await connectDatabase();

  const server = app.listen(port, "0.0.0.0", () => {
    console.log(`Invitation server listening on port ${port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
