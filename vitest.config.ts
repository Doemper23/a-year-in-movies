import { defineConfig } from "vitest/config";
export default defineConfig({ test: { exclude: ["test/edge.test.ts", "node_modules/**"] } });
