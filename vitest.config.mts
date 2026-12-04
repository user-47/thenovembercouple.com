import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Resolve the "@/…" imports the app uses (tsconfig paths), so tests can load studio modules.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});
