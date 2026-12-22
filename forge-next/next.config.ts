import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = {
  transpilePackages: ["@forge/core"],
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
};

export default withEve(nextConfig, {
  eveBuildCommand: "pnpm build:eve",
  devServerTimeoutMs: 300_000,
});
