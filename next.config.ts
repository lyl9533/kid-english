import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(process.env.NEXT_PUBLIC_STATIC_SITE === "true" && {
    output: "export",
    basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
    // Only the UI uses .tsx. Skip .ts API handlers and proxy for Pages.
    pageExtensions: ["tsx", "jsx"],
    trailingSlash: true,
  }),
};

export default nextConfig;
