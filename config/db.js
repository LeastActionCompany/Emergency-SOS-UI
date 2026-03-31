import { connectDatabase } from "../src/config/database.js";
import { getEnv } from "../src/config/env.js";

export default async function connectDB() {
  const { mongoUri } = getEnv();

  if (!mongoUri) {
    throw new Error("Mongo connection string is missing in .env");
  }

  await connectDatabase(mongoUri);
}
