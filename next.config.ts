import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // older clients blindly request /favicon.ico; the real one lives on
      // Supabase storage with the other binary assets
      {
        source: "/favicon.ico",
        destination:
          "https://kfwykfwhykltcdmkjeef.supabase.co/storage/v1/object/public/docs/favicon.ico",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
