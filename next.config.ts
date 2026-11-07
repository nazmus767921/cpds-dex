import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  output: "standalone",
  serverExternalPackages: ["@electric-sql/pglite"],
  experimental: {
    serverActions: {
      bodySizeLimit: "100mb",
    },
    optimizePackageImports: ["lucide-react", "@base-ui/react", "date-fns"],
  },
  outputFileTracingIncludes: {
    "/*": [
      "./drizzle/migrations/**/*",
      "./node_modules/@electric-sql/pglite/dist/**/*",
    ],
  },
  async redirects() {
    return [
      {
        source: "/admin",
        destination: "/settings",
        permanent: false,
      },
      {
        source: "/reports/groups/:id",
        destination: "/groups/:id",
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
