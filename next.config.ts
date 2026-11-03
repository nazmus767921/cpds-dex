import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["mineral-relates-serves-toxic.trycloudflare.com"],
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
        source: "/reports/groups/:id",
        destination: "/groups/:id",
        permanent: false,
      },
      {
        source: "/reports/combined",
        destination: "/reports",
        permanent: false,
      },
      {
        source: "/reports/groups",
        destination: "/reports",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
