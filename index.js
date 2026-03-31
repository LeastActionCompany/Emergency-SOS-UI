import { bootstrap } from "./src/server.js";

bootstrap().catch((error) => {
  console.error("Failed to start NGO-LA backend", error);
  process.exit(1);
});
