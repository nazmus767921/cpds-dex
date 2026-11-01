import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      {
        source: "/settings",
        destination: "/dashboard",
        permanent: false,
      },
      {
        source: "/admin",
        destination: "/users",
        permanent: false,
      },
      {
        source: "/reports",
        destination: "/reports/combined",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
