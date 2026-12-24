import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  define: {
    "process.env.NEXT_PUBLIC_BUILD_ID": JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? Date.now().toString(36)),
    "process.env.NEXT_PUBLIC_SITE_URL": JSON.stringify(process.env.NEXT_PUBLIC_SITE_URL ?? "https://web-dev-study.vercel.app"),
    "process.env.VERCEL_PROJECT_PRODUCTION_URL": JSON.stringify(process.env.VERCEL_PROJECT_PRODUCTION_URL ?? ""),
  },
});
