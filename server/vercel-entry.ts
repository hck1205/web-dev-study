import { createHandler } from "./private-handler.ts";
import { createNodeHandler } from "./node-handler.ts";

// Vite is a static frontend; use Vercel's Node req/res function entry point.
export default createNodeHandler(createHandler());
