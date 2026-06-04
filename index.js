import "dotenv/config";
import { runPipeline } from "./src/pipeline.js";

runPipeline().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
