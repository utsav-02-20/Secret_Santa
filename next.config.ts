import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

const hasAmplifyOutputs = fs.existsSync(
  path.join(process.cwd(), "amplify_outputs.json")
);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    resolveAlias: {
      "@/lib/amplify-outputs-loader": hasAmplifyOutputs
        ? "./amplify_outputs.json"
        : "./lib/amplify_outputs.placeholder.json",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
