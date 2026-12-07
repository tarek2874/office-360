import type { NextConfig } from "next";
const isGitHubPages = process.env.GITHUB_PAGES === "true";
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: isGitHubPages ? "/office-360" : "",
  env: { NEXT_PUBLIC_BASE_PATH: isGitHubPages ? "/office-360" : "" },
  images: { unoptimized: true },
  poweredByHeader: false
};
export default nextConfig;
