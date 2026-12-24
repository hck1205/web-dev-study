import { createHandler } from "../server/private-handler.ts";
import { createNodeHandler } from "../server/node-handler.ts";

// Vite is a static frontend; use Vercel's Node req/res function entry point.
export default createNodeHandler(createHandler());
