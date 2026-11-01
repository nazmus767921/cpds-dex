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
      {
        source: "/reports/groups/:id",
        destination: "/groups/:id",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
