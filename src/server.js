import { createApp } from "./app.js";
import { getEnv } from "./config/env.js";
import { connectDatabase } from "./config/database.js";

export async function bootstrap() {
  const env = getEnv();
  await connectDatabase(env.mongoUri);

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Guardian Diaper Node API running on http://localhost:${env.port}/api/v1`);
  });
}
