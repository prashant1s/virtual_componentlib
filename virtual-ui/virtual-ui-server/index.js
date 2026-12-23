import app from "./app.js";
import connectDB from "./configs/connectDB.js";
import { assertCoreConfig, env } from "./configs/env.js";

const start = async () => {
  try {
    assertCoreConfig();
    await connectDB();
    app.listen(env.port, () => {
      console.log(`VirtualUI API listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error(`Server startup failed: ${error.message}`);
    process.exitCode = 1;
  }
};

start();
