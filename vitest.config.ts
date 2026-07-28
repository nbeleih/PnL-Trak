import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      // `server-only`/`client-only` throw on import in a plain node runtime.
      "server-only": path.resolve(__dirname, "src/test/empty-module.ts"),
      "client-only": path.resolve(__dirname, "src/test/empty-module.ts"),
    },
  },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    environment: "node",
  },
})
